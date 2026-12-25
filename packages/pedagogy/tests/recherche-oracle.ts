/**
 * Lecture d'un énoncé anglais et calcul indépendant : rien ici n'appelle le
 * moteur. Un petit évaluateur en nombres complexes flottants lit les écritures
 * de l'élève (« 3(x + 7) − 5x », « 2⁸⁻¹³ », « (3 ± √17)/2 » mis à part).
 */
export type Cx = { re: number; im: number };
const C = (re: number, im = 0): Cx => ({ re, im });
const mul = (a: Cx, b: Cx) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const div = (a: Cx, b: Cx) => { const n = b.re ** 2 + b.im ** 2; return C((a.re * b.re + a.im * b.im) / n, (a.im * b.re - a.re * b.im) / n); };
const pow = (a: Cx, n: number): Cx => { if (a.im === 0 && !Number.isInteger(n)) return C(a.re ** n); let r = C(1); for (let i = 0; i < Math.abs(n); i++) r = mul(r, a); return n < 0 ? div(C(1), r) : r; };
const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+", "ˣ": "×" };

/** Valeur d'une écriture ; les variables viennent de `env`. */
export function calc(src: string, env: Record<string, number> = {}): Cx {
  // « 7²⁺⁵ » devient « 7^(2+5) », puis les milliers perdent leur virgule
  const s = src.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ˣ]+/g, (m) => `^(${[...m].map((c) => SUP[c]).join("")})`).replace(/−/g, "-").replace(/\[/g, "(").replace(/\]/g, ")").replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/\s/g, "");
  let i = 0;
  const sum = (): Cx => { let v = prod(); while (s[i] === "+" || s[i] === "-") { const op = s[i++], w = prod(); v = op === "+" ? C(v.re + w.re, v.im + w.im) : C(v.re - w.re, v.im - w.im); } return v; };
  const prod = (): Cx => {
    let v = unary();
    for (;;) {
      if (s[i] === "×" || s[i] === "*") { i++; v = mul(v, unary()); } else if (s[i] === "÷" || s[i] === "/") { i++; v = div(v, unary()); }
      else if (i < s.length && /[(\da-zA-Z√]/.test(s[i]!)) v = mul(v, unary()); else return v;
    }
  };
  const unary = (): Cx => { if (s[i] === "-") { i++; const v = unary(); return C(-v.re, -v.im); } if (s[i] === "+") { i++; return unary(); } return power(); };
  const power = (): Cx => { let v = atom(); while (s[i] === "^") { i++; const n = unary(); v = pow(v, n.re); } return v; };
  const atom = (): Cx => {
    if (s[i] === "(") { i++; const v = sum(); if (s[i++] !== ")") throw new Error(`parenthèse : ${src}`); return v; }
    if (s[i] === "√") { i++; return C(Math.sqrt(atom().re)); }
    if (s.startsWith("ln", i)) { i += 2; return C(Math.log(power().re)); }
    const n = /^\d+(\.\d+)?/.exec(s.slice(i)); if (n) { i += n[0].length; return C(Number(n[0])); }
    const name = Object.keys(env).sort((a, b) => b.length - a.length).find((k) => s.startsWith(k, i)); if (name) { i += name.length; return C(env[name]!); }
    if (s[i] === "i") { i++; return C(0, 1); } if (s[i] === "e") { i++; return C(Math.E); }
    throw new Error(`illisible : ${src} à « ${s.slice(i)} »`);
  };
  const v = sum(); if (i !== s.length) throw new Error(`reste « ${s.slice(i)} » dans ${src}`); return v;
}
export const real = (src: string, env: Record<string, number> = {}) => { const v = calc(src, env); if (Math.abs(v.im) > 1e-9) throw new Error(`complexe : ${src}`); return v.re; };
export const near = (a: number, b: number) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
export const same = (a: Cx, b: Cx) => near(a.re, b.re) && near(a.im, b.im);
/** Entiers d'un texte, avec leur signe quand il est collé. */
export const nums = (s: string) => [...s.replace(/(\d),(?=\d{3}(?!\d))/g, "$1").replace(/−/g, "-").matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));
