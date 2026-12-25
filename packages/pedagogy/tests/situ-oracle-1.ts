/** Oracles des situations, lot 1 : chaque réponse est recalculée à partir du seul texte anglais. */
import { N, only, type Oracle } from "./arcade-oracle";

const inBase = (s: string, b: number) => parseInt(s, b);
const divs = (x: number) => Array.from({ length: x }, (_, k) => k + 1).filter((k) => x % k === 0);

export const SITU_ORACLES_1: Record<string, Oracle> = {
  "situ-bases": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /lamps form a code: ([a-z, ]+) \(/.exec(t))) return inBase(m[1]!.split(", ").map((w) => (w === "on" ? "1" : "0")).join(""), 2);
    if ((m = /show the number (\d+)/.exec(t))) return Number(Number(m[1]).toString(2));
    if ((m = /bags of (\d+).*She has (\d+) crates, (\d+) bags and (\d+) loose/.exec(t))) { const [b, cr, sa, lo] = m.slice(1).map(Number) as [number, number, number, number]; return cr * b * b + sa * b + lo; }
    if ((m = /bags of (\d+).*receives (\d+) mangoes/.exec(t))) { const b = Number(m[1]), n = Number(m[2]); return [Math.floor(n / (b * b)), Math.floor((n % (b * b)) / b), n % b]; }
    if ((m = /counts in base (\d+)\. It shows (\d+)\./.exec(t))) { const b = Number(m[1]); return Number((inBase(m[2]!, b) + 1).toString(b)); }
    if ((m = /counters show (\d+) and (\d+)\./.exec(t))) return Number((inBase(m[1]!, 2) + inBase(m[2]!, 2)).toString(2));
    if (/padlocks/.test(t)) { const v = (l: string) => { const [s, b] = /(\d+) in base (\d+)/.exec(l)!.slice(1) as [string, string]; return inBase(s, Number(b)); }; const best = Math.max(...i.spec.options.map((o: any) => v(o.label))); return only(i, (l) => v(l) === best); }
    return `situation inconnue : ${t}`;
  },
  "situ-ensembles": (i) => {
    const t = `${i.statement} ${i.question}`;
    let m: RegExpMatchArray | null;
    if ((m = /out of (\d+) Form 4 students, (\d+) are in the drama club, (\d+) in the chemistry club and (\d+) in neither/.exec(t))) {
      const [T, A, B, O] = m.slice(1).map(Number) as [number, number, number, number], both = A + B - (T - O);
      return /at least one/.test(t) ? T - O : /drama club only/.test(t) ? [both, A - both] : both;
    }
    if ((m = /divisors of (\d+) and B is the set of divisors of (\d+)/.exec(t))) {
      const A = divs(Number(m[1])), B = divs(Number(m[2])), I = A.filter((x) => B.includes(x)).length, U = new Set([...A, ...B]).size;
      return /A ∪ B and A ∩ B/.test(t) ? [U, I] : I;
    }
    if ((m = /coach of (\d+) passengers.* (\d+) have a bag in the hold\.( How| [A-Z])?/.exec(t)) && !/return ticket/.test(t)) return Number(m[1]) - Number(m[2]);
    if (/return ticket/.test(t)) {
      const [T, S, R, both] = N(i.statement) as [number, number, number, number], none = T - (S + R - both);
      return /but no bag/.test(t) ? [R - both, none] : none;
    }
    if ((m = /offers (\d+) toppings/.exec(t))) { const n = Number(m[1]); return /at least one/.test(t) ? [2 ** n - 1, n] : 2 ** n; }
    return `situation inconnue : ${t}`;
  },
};
