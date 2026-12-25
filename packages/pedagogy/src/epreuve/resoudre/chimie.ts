/** Chimie : formules, équations équilibrées par le calcul, quantités de matière, solutions, piles. Et noyaux. */
import { Q, pgcd, ppcm } from "../formel";
import type { Competence } from "../lexique";
import type { Corrige, Solveur, Sujet } from "../extraire";
import { plat } from "../texte";
import { chiffres, grandeurs, prendre } from "./grandeurs";

// ───────── formules ─────────

const EL = "H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm".split(" ");
const MASSES: Record<string, number> = { H: 1, C: 12, N: 14, O: 16, F: 19, Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, K: 39, Ca: 40, Cr: 52, Mn: 55, Fe: 56, Ni: 58.7, Cu: 63.5, Zn: 65.4, Br: 80, Ag: 108, Sn: 118.7, I: 127, Ba: 137, Pb: 207 };
export type Formule = { at: Map<string, number>; ch: number };
/** « C_4H_10 », « Fe(OH)_2 », « MnO4- », « Cu2+ », « SO_4^(2-) ». */
export function formule(brut: string): Formule | null {
  let s = brut.replace(/\s/g, "").replace(/\((?:aq|s|g|l)\)$/, "").replace(/_/g, ""), ch = 0, m: RegExpExecArray | null;
  if (/^e-?$/.test(s) || s === "e^-") return { at: new Map(), ch: -1 };
  if ((m = /\^\(?(\d*)([+-])\)?$/.exec(s))) { ch = Number(m[1] || 1) * (m[2] === "+" ? 1 : -1); s = s.slice(0, m.index); }
  else if ((m = /(\d*)([+-])$/.exec(s))) {
    const corps = s.slice(0, m.index), seul = /^[A-Z][a-z]?$/.test(corps), d = m[1]!;
    // Cu2+ : 2 est la charge ; MnO4− : 4 est un indice ; SO42− : le dernier chiffre est la charge.
    const c = seul ? d : d.length > 1 ? d.slice(-1) : "";
    ch = Number(c || 1) * (m[2] === "+" ? 1 : -1); s = corps + (seul ? "" : d.slice(0, d.length - c.length));
  }
  const at = new Map<string, number>();
  let i = 0;
  const bloc = (f: number): boolean => {
    while (i < s.length && s[i] !== ")") {
      if (s[i] === "(") { const d = i; i++; const avant = new Map(at); if (!bloc(0)) return false; const fin = i; if (s[i] !== ")") return false; i++; const n = /^\d+/.exec(s.slice(i)); if (n) i += n[0].length; const apres = i, k = Number(n?.[0] ?? 1) * (f || 1); at.clear(); for (const [a, b] of avant) at.set(a, b); const inter = formule(s.slice(d + 1, fin)); if (!inter) return false; for (const [a, b] of inter.at) at.set(a, (at.get(a) ?? 0) + b * k); i = apres; continue; }
      const e = /^([A-Z][a-z]?)(\d*)/.exec(s.slice(i)); if (!e) return false;
      const sy = EL.includes(e[1]!) ? e[1]! : EL.includes(e[1]![0]!) && e[1]!.length > 1 ? null : null; if (!sy) return false;
      at.set(sy, (at.get(sy) ?? 0) + Number(e[2] || 1) * (f || 1)); i += e[0].length;
    }
    return true;
  };
  return s && bloc(1) && i === s.length ? { at, ch } : null;
}
const IND = "₀₁₂₃₄₅₆₇₈₉", EXP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const joli = (brut: string): string => {
  const f = formule(brut); if (!f) return brut;
  if (!f.at.size) return "e⁻";
  const nu = brut.replace(/[\s_]/g, "").replace(/\((?:aq|s|g|l)\)$/, "").replace(/\^.*$/, "").replace(/[+-]$/, ""), a = Math.abs(f.ch);
  let corps = nu; if (f.ch && !/\^/.test(brut) && a > 1) corps = nu.replace(/\d$/, "");
  return corps.replace(/\d/g, (c) => IND[Number(c)]!) + (f.ch ? `${a > 1 ? EXP[a] : ""}${f.ch > 0 ? "⁺" : "⁻"}` : "");
};
type Eq = { g: string[]; d: string[]; k?: number[] };
const ESP = String.raw`(?:\d+\s*)?(?:[A-Z][A-Za-z0-9_()]*(?:\^\(?\d*[+-]\)?|\d*[+-](?=\s|$|\)|;|\.|,))?|e\^?-)(?:\s*\((?:aq|s|g|l)\))?`;
function lireEquation(t: string): Eq | null {
  const m = new RegExp(`(${ESP}(?:\\s*\\+\\s*${ESP})*)\\s*(?:→|⟶|-+>|=>|⇌|=)\\s*(${ESP}(?:\\s*\\+\\s*${ESP})*)`).exec(t);
  if (!m) return null;
  const lot = (x: string) => x.split(/\s\+\s|(?<=[\w)])\s*\+\s+(?=[\dA-Z])/).map((y) => y.trim().replace(/^\d+\s*(?=[A-Ze])/, "")).filter(Boolean), g = lot(m[1]!), d = lot(m[2]!);
  return [...g, ...d].every((x) => formule(x)) ? { g, d } : null;
}
/** Coefficients entiers par élimination exacte ; null si l'équation n'a pas de solution unique. */
export function equilibrer(e: Eq): number[] | null {
  const F = [...e.g, ...e.d].map((x) => formule(x)!), n = F.length, el = [...new Set(F.flatMap((f) => [...f.at.keys()]))];
  const L = [...el.map((a) => F.map((f, i) => Q.of((f.at.get(a) ?? 0) * (i < e.g.length ? 1 : -1)))), F.map((f, i) => Q.of(f.ch * (i < e.g.length ? 1 : -1)))];
  const piv: number[] = []; let r = 0;
  for (let c = 0; c < n && r < L.length; c++) {
    const p = L.findIndex((l, i) => i >= r && !l[c]!.isZero()); if (p < 0) continue;
    [L[r], L[p]] = [L[p]!, L[r]!]; const k = L[r]![c]!; L[r] = L[r]!.map((x) => x.div(k));
    for (let i = 0; i < L.length; i++) if (i !== r && !L[i]![c]!.isZero()) { const q = L[i]![c]!; L[i] = L[i]!.map((x, j) => x.sub(q.mul(L[r]![j]!))); }
    piv.push(c); r++;
  }
  if (piv.length !== n - 1) return null;
  const lib = [...Array(n).keys()].find((c) => !piv.includes(c))!, v = Array.from({ length: n }, () => Q.ZERO); v[lib] = Q.ONE;
  piv.forEach((c, i) => { v[c] = L[i]![lib]!.neg(); });
  if (v.some((x) => x.sign() <= 0)) return null;
  const D = v.reduce((a, x) => ppcm(a, x.d), 1n), z = v.map((x) => (x.n * D) / x.d), G = z.reduce(pgcd, 0n);
  return z.map((x) => Number(x / G));
}
const cote1 = (l: string[], k: number[]) => l.map((x, i) => `${k[i] === 1 ? "" : `${k[i]} `}${joli(x)}`).join(" + ");
export const ecrireEq = (e: Eq, k: number[]) => `${cote1(e.g, k)} → ${cote1(e.d, k.slice(e.g.length))}`;
function verif(s: Sujet, e: Eq, k: number[]): string {
  const F = e.g.map((x) => formule(x)!), el = [...new Set(F.flatMap((f) => [...f.at.keys()]))];
  return s.t(`Vérification, des deux côtés : ${el.map((a) => `${F.reduce((t, f, i) => t + (f.at.get(a) ?? 0) * k[i]!, 0)} ${a}`).join(", ")}.`, `Check, on both sides: ${el.map((a) => `${F.reduce((t, f, i) => t + (f.at.get(a) ?? 0) * k[i]!, 0)} ${a}`).join(", ")}.`);
}

// ───────── corps connus ─────────

const CORPS: readonly (readonly [RegExp, string])[] = [
  [/\bmethan(e|ol)?\b(?!ol)/, "CH4"], [/\bmethanol\b/, "CH4O"], [/\bethane\b/, "C2H6"], [/\bpropane\b/, "C3H8"], [/\bbutane\b/, "C4H10"], [/\bpentane\b/, "C5H12"], [/\bhexane\b/, "C6H14"], [/\bheptane\b/, "C7H16"], [/\boctane\b/, "C8H18"], [/\b(ethylene|ethene)\b/, "C2H4"], [/\bpropene\b/, "C3H6"], [/\b(acetylene|ethyne)\b/, "C2H2"], [/\bethanol\b/, "C2H6O"], [/\bglucose\b/, "C6H12O6"], [/\bsaccharose|sucrose\b/, "C12H22O11"], [/\b(acide ethanoique|ethanoic acid|acide acetique|acetic acid)\b/, "C2H4O2"],
  [/\b(chlorure de sodium|sodium chloride|sel de cuisine)\b/, "NaCl"], [/\b(hydroxyde de sodium|sodium hydroxide|soude)\b/, "NaOH"], [/\b(hydroxyde de calcium|calcium hydroxide)\b/, "Ca(OH)2"], [/\b(carbonate de calcium|calcium carbonate|calcaire)\b/, "CaCO3"], [/\b(chlorure d'hydrogene|hydrogen chloride)\b/, "HCl"], [/\b(sulfate de cuivre|copper(\(ii\))? sulph?f?ate)\b/, "CuSO4"], [/\b(permanganate de potassium|potassium permanganate)\b/, "KMnO4"], [/\b(ammoniac|ammonia)\b/, "NH3"], [/\b(eau|water)\b/, "H2O"],
  [/\b(dioxyde de carbone|carbon dioxide|gaz carbonique)\b/, "CO2"], [/\b(dihydrogene|hydrogen( gas)?)\b/, "H2"], [/\b(dioxygene|oxygen( gas)?)\b/, "O2"], [/\b(diazote|nitrogen( gas)?)\b/, "N2"], [/\b(dichlore|chlorine( gas)?)\b/, "Cl2"], [/\b(dioxyde de soufre|sulph?f?ur dioxide)\b/, "SO2"],
  [/\b(magnesium)\b/, "Mg"], [/\b(aluminium)\b/, "Al"], [/\b(fer|iron)\b(?! (ii|iii))/, "Fe"], [/\b(cuivre|copper)\b(?! (ii|sulph|sulf))/, "Cu"], [/\bzinc\b/, "Zn"], [/\b(argent|silver)\b/, "Ag"], [/\b(plomb|lead)\b/, "Pb"], [/\b(carbone|carbon)\b(?! (di|mono))/, "C"], [/\b(soufre|sulph?f?ur)\b(?! di)/, "S"], [/\bsodium\b(?! (chl|hyd))/, "Na"],
];
// « chlorure de sodium » n'est pas du sodium, « ions cuivre » n'est pas du cuivre.
const corpsDans = (t: string): string[] => {
  const nu = t.replace(/\b(?:\w+(?:ure|ate|yde|ite)|ions?) (?:de |d'|of )?(?:sodium|fer|cuivre|zinc|argent|plomb|magnesium|aluminium|carbone|soufre)\b/g, " ");
  return [...new Set(CORPS.filter(([re, f]) => re.test(/^[A-Z][a-z]?$/.test(f) ? nu : t)).map(([, f]) => f))];
};
const formulesDans = (t: string): string[] => [...new Set([...t.matchAll(/(?<![A-Za-z(])((?:[A-Z][a-z]?_?\d*|\((?:[A-Z][a-z]?_?\d*)+\)_?\d*){1,6})(?![A-Za-z'(+^-])/g)].map((m) => m[1]!.replace(/_/g, "")).filter((x) => (/\d/.test(x) || /^(NaCl|HCl|NaOH|KOH|KCl|CO|NO|MgO|CuO|FeO|ZnO|CaO|HBr|AgCl)$/.test(x)) && formule(x) && !/^[A-Z]\d$/.test(x)))];
const meme = (a: string, b: string) => { const x = formule(a), y = formule(b); return !!x && !!y && x.at.size === y.at.size && [...x.at].every(([k, v]) => y.at.get(k) === v); };

/** Masses atomiques données par l'énoncé, sinon les valeurs usuelles des lycées. */
export function atomiques(t: string): { m: Record<string, number>; donnees: Set<string> } {
  const m: Record<string, number> = { ...MASSES }, donnees = new Set<string>();
  for (const x of t.matchAll(/(?<![A-Za-z])(?:M\s*\(\s*)?([A-Z][a-z]?)\s*\)?\s*[:=]\s*(\d+(?:[.,]\d+)?)(?!\s*(?:°|cm|m\b|V|A\b|mol|N\b|J|W|L|%|\d|Ω|kg|s\b))/g)) if (EL.includes(x[1]!) && MASSES[x[1]!] !== undefined) { const v = Number(x[2]!.replace(",", ".")); if (Math.abs(v - MASSES[x[1]!]!) < 1.6) { m[x[1]!] = v; donnees.add(x[1]!); } }
  return { m, donnees };
}
function molaire(f: string, t: string): { M: number; txt: string } | null {
  const x = formule(f), a = atomiques(t); if (!x || ![...x.at.keys()].every((k) => a.m[k] !== undefined)) return null;
  const M = [...x.at].reduce((s, [k, n]) => s + n * a.m[k]!, 0), v = (y: number) => String(y).replace(".", ",");
  return { M: Math.round(M * 1000) / 1000, txt: [...x.at].map(([k, n]) => (n > 1 ? `${n} × ${v(a.m[k]!)}` : v(a.m[k]!))).join(" + ") };
}
const R = (c: Competence, reponse: string, etapes: string[], partiel = false): Corrige => ({ competence: c, reponse, etapes, partiel });

// ───────── équations ─────────

const HYDRO: readonly (readonly [string, string])[] = [];
void HYDRO;
const inconnuA = (s: Sujet): string | null => { const m = /(?:formule brute|formule|A)\s*[:=]?\s*(C_?\d+H_?\d+(?:O_?\d*)?)/.exec(`${s.e}\n${s.q}`); return m ? m[1]!.replace(/_/g, "") : null; };
const equationS: Solveur = (s) => {
  if (!/(equilibr|equation|balance)/.test(s.pq) || /(horaire|differentielle|electrode|demi-|half|nucleaire|nuclear|desintegr|trajectoire|dosage|pile|cartesienne)/.test(s.pq)) return null;
  const t = `${s.pe} ${s.pq}`, e = lireEquation(s.q) ?? (/(equilibr|balance|recopi)/.test(s.pq) ? lireEquation(s.e) : null);
  if (e && !/(combustion|burn)/.test(s.pq)) { const k = equilibrer(e); return k && R("c-equilibrer", ecrireEq(e, k), [s.t("On ne change jamais les formules : on place des coefficients devant elles.", "Never change the formulas: put coefficients in front of them."), ecrireEq(e, k), verif(s, e, k)]); }
  if (/(combustion|brule|burn)/.test(t) && !/incomplete/.test(s.pq)) {
    const org = (x: string) => { const f = formule(x); return !!f && f.at.has("C") && f.at.has("H") && [...f.at.keys()].every((y) => "CHO".includes(y)); };
    const c = [...new Set([...formulesDans(s.q), ...corpsDans(s.pq)])].filter(org), d = c.length ? c : [...new Set([...formulesDans(s.e), ...corpsDans(s.pe), inconnuA(s) ?? ""])].filter((x) => x && org(x)), u = d.filter((x, i) => d.findIndex((y) => meme(x, y)) === i);
    if (u.length !== 1) return e ? (() => { const k = equilibrer(e); return k && R("c-combustion", ecrireEq(e, k), [ecrireEq(e, k), verif(s, e, k)]); })() : null;
    const q: Eq = { g: [u[0]!, "O2"], d: ["CO2", "H2O"] }, k = equilibrer(q); if (!k) return null;
    return R("c-combustion", ecrireEq(q, k), [s.t("Une combustion complète ne donne que du dioxyde de carbone et de l'eau.", "Complete combustion gives only carbon dioxide and water."), s.t("On équilibre le carbone, puis l'hydrogène, et l'oxygène en dernier.", "Balance carbon, then hydrogen, and oxygen last."), ecrireEq(q, k), verif(s, q, k)]);
  }
  return null;
};

type Couple = { ox: string; red: string };
/** Demi-équation en milieu acide : O avec H₂O, H avec H⁺, charges avec e⁻. */
function demi(c: Couple): { txt: string; ox: number; red: number; h: number; o: number; e: number } | null {
  const A = formule(c.ox), B = formule(c.red); if (!A || !B) return null;
  const el = [...new Set([...A.at.keys(), ...B.at.keys()])].filter((x) => x !== "O" && x !== "H"); if (el.length !== 1) return null;
  const a = A.at.get(el[0]!) ?? 0, b = B.at.get(el[0]!) ?? 0; if (!a || !b) return null;
  const L = (a * b) / Number(pgcd(BigInt(a), BigInt(b))), ox = L / a, red = L / b, o = ox * (A.at.get("O") ?? 0) - red * (B.at.get("O") ?? 0), h = 2 * o + red * (B.at.get("H") ?? 0) - ox * (A.at.get("H") ?? 0), e = ox * A.ch + h - red * B.ch;
  if (o < 0 || h < 0 || e <= 0) return null;
  const k = (n: number) => (n === 1 ? "" : `${n} `);
  return { ox, red, h, o, e, txt: `${k(ox)}${joli(c.ox)}${h ? ` + ${k(h)}H⁺` : ""} + ${k(e)}e⁻ → ${k(red)}${joli(c.red)}${o ? ` + ${k(o)}H₂O` : ""}` };
}
const IONF = String.raw`[A-Z][A-Za-z0-9_]*(?:\^\(?\d*[+-]\)?|\d*[+-])?`;
const couples = (t: string): Couple[] => { const o = new Map<string, Couple>(); for (const m of t.matchAll(new RegExp(`(?<![A-Za-z])(${IONF})\\s*/\\s*(${IONF})(?![A-Za-z])`, "g"))) { const c = { ox: m[1]!, red: m[2]! }; if (demi(c)) o.set(`${c.ox}/${c.red}`, c); } return [...o.values()]; };
const demiS: Solveur = (s) => {
  if (!/(demi-?equation|half-?(equation|reaction))/.test(s.pq)) return null;
  const ici = couples(s.q), c = ici.length ? ici : couples(s.e); if (!c.length || c.length > 3) return null;
  const d = c.map((x) => demi(x)!); return R("c-demi", d.map((x) => x.txt).join(" ; "), [s.t("On équilibre l'élément oxydé ou réduit, puis O avec H₂O, puis H avec H⁺, enfin les charges avec des électrons.", "Balance the element, then O with H₂O, then H with H⁺, then the charges with electrons."), ...d.map((x) => x.txt)]);
};
const potentiels = (t: string) => { const o: { c: Couple; E: number }[] = []; for (const m of t.matchAll(new RegExp(`(${IONF})\\s*/\\s*(${IONF})[^/;]{0,12}?(?:\\(|:|=)\\s*(?:E°?[^=\\d]{0,14}=\\s*)?([+-]?\\s*\\d+[.,]\\d+)\\s*V`, "g"))) { const c = { ox: m[1]!, red: m[2]! }; if (demi(c)) o.push({ c, E: Number(m[3]!.replace(/\s/g, "").replace(",", ".")) }); } return o; };
function bilan(a: Couple, b: Couple): { eq: string; e: Eq; k: number[] } | null {
  // a : oxydant le plus fort ; b : fournit le réducteur.
  const x = demi(a), y = demi(b); if (!x || !y) return null;
  const e: Eq = { g: [a.ox, b.red, ...(x.h * y.e > y.h * x.e ? ["H+"] : [])], d: [a.red, b.ox, ...(x.o * y.e > y.o * x.e ? ["H2O"] : [])] }, k = equilibrer(e);
  if (k) return { eq: ecrireEq(e, k), e, k };
  const L = (x.e * y.e) / Number(pgcd(BigInt(x.e), BigInt(y.e))), p = L / x.e, q = L / y.e, h = p * x.h - q * y.h, o = p * x.o - q * y.o; if (h < 0 || o < 0) return null;
  const e2: Eq = { g: [a.ox, b.red, ...(h ? ["H+"] : [])], d: [a.red, b.ox, ...(o ? ["H2O"] : [])] }, k2 = [p * x.ox, q * y.red, ...(h ? [h] : []), p * x.red, q * y.ox, ...(o ? [o] : [])], G = k2.reduce((u, v) => Number(pgcd(BigInt(u), BigInt(v))), 0);
  const k3 = k2.map((z) => z / G); return { eq: ecrireEq(e2, k3), e: e2, k: k3 };
}
const redoxS: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`, T = `${s.e}\n${s.q}`, P = potentiels(T);
  if (/(force electromotrice|f\.?e\.?m\b|e\.?m\.?f|tension (de|aux bornes de) la pile|standard cell potential)/.test(s.pq) && P.length === 2 && !/(definir|nernst)/.test(s.pq)) { const [a, b] = [...P].sort((x, y) => y.E - x.E) as [typeof P[0], typeof P[0]], v = a.E - b.E; return R("c-pile", `E = ${v.toFixed(2).replace(".", ",")} V`, [s.t(`Le couple de plus grand potentiel, ${joli(a.c.ox)}/${joli(a.c.red)}, forme le pôle positif.`, `The couple with the higher potential, ${joli(a.c.ox)}/${joli(a.c.red)}, is the positive pole.`), `E = E°(+) − E°(−) = ${a.E.toFixed(2).replace(".", ",")} − (${b.E.toFixed(2).replace(".", ",").replace("-", "−")}) = ${v.toFixed(2).replace(".", ",")} V`]); }
  if (/(electrode|equation-bilan|equation bilan|equation de la reaction|overall equation|equation du fonctionnement)/.test(s.pq) && !/(combustion|hydratation|nitration|substitution|addition)/.test(s.pq)) {
    let a: Couple | null = null, b: Couple | null = null;
    if (P.length === 2 && !(/(dosage|dose|titr)/.test(s.pq) && !/(pile|cell)/.test(s.pq))) { const [x, y] = [...P].sort((u, v) => v.E - u.E) as [typeof P[0], typeof P[0]]; a = x.c; b = y.c; }
    else { const c = couples(T); if (c.length === 2) { const f = c.findIndex((x) => /MnO|Cr_?2/.test(x.ox)); if (f >= 0 && /(dosage|dose|titr|oxyd|redox|permanganate|dichromate)/.test(t)) { a = c[f]!; b = c[1 - f]!; } } }
    if (!a || !b) return null;
    const x = demi(a)!, y = demi(b)!, z = bilan(a, b); if (!z) return null;
    const inv = y.txt.split(" → ").reverse().join(" → "), ele = /electrode/.test(s.pq), pile = /\bpile\b|cell/.test(t);
    return R(pile ? "c-pile" : /dosage|titr/.test(t) ? "c-dosage-redox" : "c-redox", ele ? `${x.txt} ; ${inv} ; ${z.eq}` : z.eq, [s.t(`Réduction${pile ? ", au pôle positif" : ""} : ${x.txt}`, `Reduction${pile ? ", at the positive pole" : ""}: ${x.txt}`), s.t(`Oxydation${pile ? ", au pôle négatif" : ""} : ${inv}`, `Oxidation${pile ? ", at the negative pole" : ""}: ${inv}`), x.e !== y.e ? s.t(`On multiplie pour échanger autant d'électrons des deux côtés : ${(x.e * y.e) / Number(pgcd(BigInt(x.e), BigInt(y.e)))} e⁻.`, `Multiply so that the electrons cancel: ${(x.e * y.e) / Number(pgcd(BigInt(x.e), BigInt(y.e)))} e⁻.`) : "", z.eq]);
  }
  return null;
};
const PREC: Record<string, string> = { "Fe2+": "Fe(OH)2", "Fe3+": "Fe(OH)3", "Cu2+": "Cu(OH)2", "Zn2+": "Zn(OH)2", "Al3+": "Al(OH)3" };
const precipites: Solveur = (s) => {
  if (!/(precipite|precipitat)/.test(`${s.pq} ${s.pe}`)) return null;
  const t = `${s.pe} ${s.pq}`, base = /(soude|hydroxyde de sodium|sodium hydroxide|naoh)/.test(t); if (!base) return null;
  const c = [/(precipite vert|green precipitate)/, /(rouille|rust|brown|brun-rouge)/, /(precipite bleu|blue precipitate)/].map((r) => r.test(t)), i = c.indexOf(true); if (c.filter(Boolean).length !== 1) return null;
  const ion = ["Fe2+", "Fe3+", "Cu2+"][i]!, nom = [["fer II", "iron(II)"], ["fer III", "iron(III)"], ["cuivre II", "copper(II)"]][i]!;
  if (/(equation)/.test(s.pq)) { const e: Eq = { g: [ion, "OH-"], d: [PREC[ion]!] }, k = equilibrer(e); return k && R("c-precipites", ecrireEq(e, k), [s.t(`Le précipité est l'hydroxyde de ${nom[0]}.`, `The precipitate is ${nom[1]} hydroxide.`), ecrireEq(e, k)]); }
  if (/(quel (est l')?ion|ion .*(evidence|identifi)|which ion|identify)/.test(s.pq)) return R("c-tests-cations", s.t(`ion ${nom[0]}, ${joli(ion)}`, `${nom[1]} ion, ${joli(ion)}`), [s.t(`La soude donne un précipité ${["vert", "rouille", "bleu"][i]} avec les ions ${nom[0]}.`, `Sodium hydroxide gives a ${["green", "rust-brown", "blue"][i]} precipitate with ${nom[1]} ions.`)]);
  return null;
};

// ───────── quantités de matière et solutions ─────────

const G = (s: Sujet) => grandeurs(s);
const VM = (s: Sujet): number | null => { const v = prendre(G(s), { dim: "L/mol" }), oc = /(?:mole of (?:any |a )?gas(?: occupies)?|mole d'un gaz(?: occupe)?|occupies|occupe)[^\d.;]{0,24}(\d+(?:[.,]\d+)?) ?(?:dm\^3|l\b)/.exec(`${s.pe} ${s.pq}`); return v ? v.v : oc ? Number(oc[1]!.replace(",", ".")) : /(cntp|c\.n\.t\.p|conditions normales|s\.?t\.?p)/.test(`${s.pe} ${s.pq}`) ? 22.4 : null; };
/** Corps dont parle la question, sinon l'unique corps de l'énoncé. */
function corps(s: Sujet, dim?: string): string | null {
  const net = (l: string[]) => l.filter((x, i) => l.findIndex((y) => meme(x, y)) === i), q = net([...formulesDans(s.q), ...corpsDans(s.pq)]); if (q.length === 1) return q[0]!; if (q.length) return null;
  // La donnée utilisée est écrite « 2,8 g de limaille de fer ».
  const g = dim ? G(s).filter((x) => x.dim === dim) : []; if (g.length === 1) { const v = net(corpsDans(g[0]!.apres.slice(0, 34))); if (v.length === 1) return v[0]!; }
  const e = net([...formulesDans(s.e), ...corpsDans(s.pe)]).filter((x, _, l) => l.length === 1 || !meme(x, "H2O")); return e.length === 1 ? e[0]! : null;
}
const Mde = (s: Sujet, f: string | null): { M: number; txt: string } | null => {
  const l = [...new Set(G(s).filter((x) => x.dim === "g/mol" && !/^[A-Z][a-z]?$/.test(x.sym)).map((x) => x.v))];
  // « Sa masse molaire est 180 g/mol » : la valeur donnée passe avant un corps seulement cité.
  const don = /(?:masse molaire|molar mass|masse moleculaire)[^.;\d]{0,40}?(\d+(?:[.,]\d+)?) ?g/.exec(`${s.pe} ${s.pq}`), dq = f && (formulesDans(s.q).length || corpsDans(s.pq).length);
  if (don && !dq) return { M: Number(don[1]!.replace(",", ".")), txt: "" };
  if (f) return molaire(f, `${s.e}\n${s.q}`);
  return l.length === 1 ? { M: l[0]!, txt: "" } : null;
};
const masseMolaire: Solveur = (s) => {
  if (!/(masse molaire|molar mass|relative (molecular|formula) mass|masse moleculaire)/.test(s.pq) || /(deduire la formule|determiner la formule|densite)/.test(s.pq)) return null;
  const f = corps(s), m = f && molaire(f, `${s.e}\n${s.q}`); if (!f || !m || !m.txt || /^[\d,]+$/.test(m.txt)) return null;
  return R("c-masse-molaire", `M(${joli(f)}) = ${chiffres(m.M, 5)} g/mol`, [s.t("On additionne les masses molaires de tous les atomes de la formule.", "Add the molar masses of all the atoms in the formula."), `M(${joli(f)}) = ${m.txt} = ${chiffres(m.M, 5)} g/mol`]);
};
const moles: Solveur = (s) => {
  if (!/(quantite de matiere|nombre de moles?|number of moles?|how many moles|amount of substance|combien de moles)/.test(s.pq)) return null;
  const g = G(s), m = prendre(g, { dim: "kg" }), f = corps(s, "kg"), V = prendre(g, { dim: "m3" }), C = prendre(g, { dim: "mol/L" });
  if (m && !(V && /(gaz|gas|solution (de|d'|acide))/.test(s.pq))) { const M = Mde(s, f); if (!M) return null; const n = (m.v * 1000) / M.M; return R("c-mole", `n = ${chiffres(n)} mol`, ["n = m ÷ M", `n = ${chiffres(m.v * 1000, 5)} ÷ ${chiffres(M.M, 5)} = ${chiffres(n)} mol`]); }
  if (V && C && !m) { const n = C.v * V.v * 1000; return R("c-concentration", `n = ${chiffres(n)} mol`, ["n = C × V", `n = ${chiffres(C.v)} × ${chiffres(V.v * 1000)} = ${chiffres(n)} mol`]); }
  const vm = VM(s); if (V && !C && !m && vm && /(gaz|gas|cntp|s\.?t\.?p|dihydrogene|dioxygene|dioxyde|hydrogen|oxygen)/.test(`${s.pe} ${s.pq}`)) { const n = (V.v * 1000) / vm; return R("c-volume-molaire", `n = ${chiffres(n)} mol`, ["n = V ÷ Vm", `n = ${chiffres(V.v * 1000)} ÷ ${chiffres(vm)} = ${chiffres(n)} mol`]); }
  return null;
};
/** D'une quantité connue à une autre, à travers l'équation équilibrée. */
const stoechio: Solveur = (s) => {
  const t = `${s.pe}\n${s.pq}`, T = `${s.e}\n${s.q}`; if (!/(masse|volume|mass|quantite|moles)/.test(s.pq) || /(solution|concentration|dosage|equivalence|exces|limitant|limiting)/.test(s.pq)) return null;
  let e = lireEquation(T), k = e && equilibrer(e);
  if (!e && /(brule|combustion|burn)/.test(t)) { const c = [...formulesDans(T), ...corpsDans(t)].filter((x) => { const f = formule(x)!; return f.at.has("C") && f.at.has("H"); }), u = c.filter((x, i) => c.findIndex((y) => meme(x, y)) === i); if (u.length === 1) { e = { g: [u[0]!, "O2"], d: ["CO2", "H2O"] }; k = equilibrer(e); } }
  if (!e || !k) return null;
  const esp = [...e.g, ...e.d], idx = (l: string[]) => [...new Set(l.map((f) => esp.findIndex((x) => meme(x, f))).filter((i) => i >= 0))];
  const verbe = s.pq.search(/(quel(le)?|calcul|determin|deduire|find|what|trouver|combien)/), dem = s.pq.slice(Math.max(0, verbe)), demQ = s.q.slice(Math.max(0, verbe)), cib = idx([...corpsDans(dem.split(/(necessaire|pour bruler|obtenu a partir)/)[0]!), ...formulesDans(demQ)]);
  const g = G(s).filter((x) => x.dim === "kg" || x.dim === "mol" || (x.dim === "m3" && !/(solution|acide|acid)/.test(x.apres)));
  const conn = g.map((x) => ({ x, i: idx([...corpsDans(x.apres.slice(0, 34)), ...(formulesDans(T.slice(0)).filter((f) => new RegExp(`^\\s*(?:de |d'|of )?${f.toLowerCase()}\\b`).test(x.apres)))]) })).filter((y) => y.i.length === 1);
  // « 3,6 g de A » : A est l'unique combustible de l'exercice.
  if (!conn.length && g.length === 1 && /^\s*(?:de |of )a\b/.test(g[0]!.apres)) conn.push({ x: g[0]!, i: [0] });
  // Résultat précédent : « n = 0,05 mol », pour le réactif dont on vient de parler.
  if (!conn.length && g.length === 1 && g[0]!.dim === "kg") { const i = idx(corpsDans(g[0]!.apres)); if (i.length === 1) conn.push({ x: g[0]!, i }); }
  const src = conn.filter((y) => !cib.includes(y.i[0]!)); if (cib.length !== 1 || src.length < 1 || new Set(src.map((y) => y.i[0])).size !== 1) return null;
  const a = src[0]!.i[0]!, b = cib[0]!, x = src[0]!.x, Ma = molaire(esp[a]!, T), Mb = molaire(esp[b]!, T), vm = VM(s), et: string[] = [ecrireEq(e, k)];
  let n: number; if (x.dim === "mol") n = x.v; else if (x.dim === "kg" && Ma) { n = (x.v * 1000) / Ma.M; et.push(`n(${joli(esp[a]!)}) = ${chiffres(x.v * 1000, 5)} ÷ ${chiffres(Ma.M, 5)} = ${chiffres(n)} mol`); } else if (x.dim === "m3" && vm) { n = (x.v * 1000) / vm; et.push(`n(${joli(esp[a]!)}) = ${chiffres(x.v * 1000)} ÷ ${chiffres(vm)} = ${chiffres(n)} mol`); } else return null;
  const nb = (n * k[b]!) / k[a]!; et.push(s.t(`D'après l'équation : n(${joli(esp[b]!)}) = ${k[b]}/${k[a]} × ${chiffres(n)} = ${chiffres(nb)} mol.`, `From the equation: n(${joli(esp[b]!)}) = ${k[b]}/${k[a]} × ${chiffres(n)} = ${chiffres(nb)} mol.`));
  const comp: Competence = /(combustion|brule|burn)/.test(t) ? "c-combustion" : "c-stoechio";
  if (/volume/.test(dem)) { if (!vm || /(eau|water)$/.test(esp[b]!)) return null; const V = nb * vm; et.push(`V = n × Vm = ${chiffres(nb)} × ${chiffres(vm)} = ${chiffres(V)} L`); return R(comp, `V = ${chiffres(V)} L`, et); }
  if (/(masse|mass)/.test(dem)) { if (!Mb) return null; const m = nb * Mb.M; et.push(`m = n × M = ${chiffres(nb)} × ${chiffres(Mb.M, 5)} = ${chiffres(m)} g`); return R(comp, `m = ${chiffres(m)} g`, et); }
  return R(comp, `n = ${chiffres(nb)} mol`, et);
};
const volumeGaz: Solveur = (s) => {
  if (!/volume/.test(s.pq) || /(solution|equivalence|eau (a |distillee)|dilu|molaire)/.test(s.pq)) return null;
  const vm = VM(s), n = prendre(G(s), { dim: "mol" }); if (!vm || !n || lireEquation(`${s.e}\n${s.q}`) && corpsDans(s.pq).length) return null;
  return R("c-volume-molaire", `V = ${chiffres(n.v * vm)} L`, ["V = n × Vm", `V = ${chiffres(n.v)} × ${chiffres(vm)} = ${chiffres(n.v * vm)} L`]);
};
const solutions: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`, g = G(s); if (/(dosage|equivalence|titrat|dose|melange|mix)/.test(t)) return null;
  const V = prendre(g, { dim: "m3", mots: /(fiole|solution|volume)/ }), Cm = prendre(g, { dim: "g/L" }), C = prendre(g, { dim: "mol/L" }), m = prendre(g, { dim: "kg" }), n = prendre(g, { dim: "mol" }), M = Mde(s, corps(s, "kg")), dil = /(dilu|solution mere|stock solution)/.test(t);
  if (dil) {
    const c = [...new Set(g.filter((x) => x.dim === "mol/L").map((x) => x.v))], v = [...new Set(g.filter((x) => x.dim === "m3").map((x) => x.v))]; if (c.length !== 2 || v.length !== 1 || !/(volume|prelev|pipette)/.test(s.pq)) return null;
    const c1 = Math.max(...c), c2 = Math.min(...c), v2 = v[0]!, v1 = (c2 * v2) / c1; if (/(eau (a )?ajoute|eau distillee|water added)/.test(s.pq) || /(preleve|prend) \d/.test(t)) return null;
    return R("c-dilution", `V = ${chiffres(v1 * 1e6)} mL`, [s.t("La quantité de soluté ne change pas : C₁ × V₁ = C₂ × V₂.", "The amount of solute does not change: C₁ × V₁ = C₂ × V₂."), `V₁ = ${chiffres(c2)} × ${chiffres(v2 * 1e6)} ÷ ${chiffres(c1)} = ${chiffres(v1 * 1e6)} mL`]);
  }
  if (/(masse|mass|peser|weigh)/.test(s.pq) && !/(concentration massique|molaire|mass concentration)/.test(s.pq) && V && !m) {
    if (Cm && !C) { const x = Cm.v * V.v * 1000; return R("c-dissolution", `m = ${chiffres(x)} g`, ["m = Cm × V", `m = ${chiffres(Cm.v)} × ${chiffres(V.v * 1000)} = ${chiffres(x)} g`]); }
    if (C && !Cm && M) { const x = C.v * V.v * 1000 * M.M; return R("c-dissolution", `m = ${chiffres(x)} g`, ["m = C × V × M", `m = ${chiffres(C.v)} × ${chiffres(V.v * 1000)} × ${chiffres(M.M, 5)} = ${chiffres(x)} g`]); }
    return null;
  }
  if (!/(concentration|molarite|molarity|etiquette)/.test(s.pq) || /(ion|h_?3o|oh|ph\b)/.test(s.pq.replace(/concentration|solution|dissolution/g, ""))) return null;
  const mass = /(massique|mass concentration|g\/l)/.test(s.pq);
  if (V && m && !mass && M) { const x = (m.v * 1000) / M.M / (V.v * 1000); return R("c-concentration", `C = ${chiffres(x)} mol/L`, [`n = m ÷ M = ${chiffres(m.v * 1000)} ÷ ${chiffres(M.M, 5)} = ${chiffres((m.v * 1000) / M.M)} mol`, `C = n ÷ V = ${chiffres((m.v * 1000) / M.M)} ÷ ${chiffres(V.v * 1000)} = ${chiffres(x)} mol/L`]); }
  if (V && m && mass) { const x = m.v / V.v; return R("c-concentration", `Cm = ${chiffres(x)} g/L`, ["Cm = m ÷ V", `Cm = ${chiffres(m.v * 1000)} ÷ ${chiffres(V.v * 1000)} = ${chiffres(x)} g/L`]); }
  if (V && n && !m && !mass) { const x = n.v / (V.v * 1000); return R("c-concentration", `C = ${chiffres(x)} mol/L`, ["C = n ÷ V", `C = ${chiffres(n.v)} ÷ ${chiffres(V.v * 1000)} = ${chiffres(x)} mol/L`]); }
  const M2 = M ?? Mde(s, corps(s)); if (Cm && !C && !mass && M2 && (/mol/.test(t) || /molaire/.test(s.pq))) { const x = Cm.v / M2.M; return R("c-concentration", `C = ${chiffres(x)} mol/L`, [s.t("On passe des grammes aux moles en divisant par la masse molaire : C = Cm ÷ M.", "Divide by the molar mass to go from grams to moles: C = Cm ÷ M."), `C = ${chiffres(Cm.v)} ÷ ${chiffres(M2.M, 5)} = ${chiffres(x)} mol/L`]); }
  return null;
};
const etiquette: Solveur = (s) => (/(etiquette|label)/.test(s.pq) && /mol ?\/ ?l/.test(s.pe) ? solutions({ ...s, pq: `${s.pq} concentration molaire`, q: s.q }) : null);
const ph: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`; if (/(dosage|equivalence|melange|tampon|buffer|pka|ka\b|faible|weak|dilu|partiel)/.test(t)) return null;
  const v = /ph\s*(?:=|est de|is|vaut|egal a|of)\s*(\d+(?:[.,]\d+)?)/.exec(s.pq) ?? /ph\s*(?:=|est de|is|vaut|egal a|of)\s*(\d+(?:[.,]\d+)?)/.exec(s.pe);
  if (/(concentration).*(h_?3o|hydronium|h\^?\+|hydrogen ion)/.test(s.pq) && v) { const p = Number(v[1]!.replace(",", ".")), x = 10 ** -p; return R("c-ph-calcul", `[H₃O⁺] ≈ ${chiffres(x)} mol/L`, ["[H₃O⁺] = 10^(−pH)", `[H₃O⁺] = 10^(−${v[1]}) ≈ ${chiffres(x)} mol/L`]); }
  if (!/(calcul|determin|quel|find|what|evalu|deduire).*\bph\b/.test(s.pq) || v) return null;
  const C = prendre(G(s), { dim: "mol/L" }); if (!C) return null;
  const T2 = `${s.e} ${s.q}`, ac = /(acide chlorhydrique|hydrochloric|HCl|acide nitrique|nitric|HNO_?3|acide fort|strong acid)/i.test(T2), ba = /(soude|hydroxyde de (sodium|potassium)|sodium hydroxide|NaOH|KOH|potasse|base forte|strong base)/i.test(T2); if (ac === ba || C.v < 1e-6 || C.v > 0.11) return null;
  const x = ac ? -Math.log10(C.v) : 14 + Math.log10(C.v), a = chiffres(Math.round(x * 100) / 100, 4);
  return R("c-ph-calcul", `pH = ${a}`, [ac ? s.t("Acide fort, totalement ionisé : [H₃O⁺] = C.", "Strong acid, fully ionised: [H₃O⁺] = C.") : s.t("Base forte, totalement dissociée : [OH⁻] = C, et pH = 14 + log C à 25 °C.", "Strong base, fully dissociated: [OH⁻] = C, and pH = 14 + log C at 25 °C."), ac ? `pH = −log ${chiffres(C.v)} = ${a}` : `pH = 14 + log ${chiffres(C.v)} = ${a}`]);
};
const dosage: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`, T = `${s.e}\n${s.q}`; if (!/(dosage|equivalence|titrat|neutrali|doser|dose\b)/.test(t) || !/(concentration|trompe|conforme|titre|molarity)/.test(s.pq)) return null;
  const g = G(s), v = g.filter((x) => x.dim === "m3"), c = g.filter((x) => x.dim === "mol/L"); if (new Set(v.map((x) => x.v)).size !== 2) return null;
  const vE = v.find((x) => /(verse|equivalence|added|ajout|burette|faut|required|neutrali[sz]e)/.test(x.avant.slice(-40)) || /(equivalence|neutrali|sont verses|required|are needed)/.test(x.apres)), v0 = v.find((x) => vE && x.v !== vE.v); if (!vE || !v0) return null;
  const red = /(permanganate|mno_?4)/.test(t);
  let r = 1, eq = "", cT: number | undefined;
  if (red) { const cs = couples(T), f = cs.findIndex((x) => /MnO/.test(x.ox)), z = cs.length === 2 && f >= 0 ? bilan(cs[f]!, cs[1 - f]!) : null; if (!z) return null; r = z.k[1]! / z.k[0]!; eq = z.eq; cT = c.find((x) => /(permanganate|mno_?4)/.test(x.avant))?.v; }
  else { const mono = /(acide chlorhydrique|hydrochloric|HCl|ethano|acetique|nitrique|nitric|formique|methanoique)/i.test(T) && /(soude|hydroxyde de sodium|sodium hydroxide|NaOH|potasse|KOH)/i.test(T); if (!mono || /(sulfurique|sulph?f?uric|H_?2SO|calcium)/i.test(T) || new Set(c.map((x) => x.v)).size !== 1) return null; cT = c[0]!.v; }
  if (cT === undefined) return null;
  const x = (r * cT * vE.v) / v0.v;
  return R(red ? "c-dosage-redox" : "c-dosage", `C = ${chiffres(x)} mol/L`, [eq, s.t(`À l'équivalence, les réactifs sont dans les proportions de l'équation${r === 1 ? " : C × V = C' × V'" : ` : n(dosé) = ${r} × n(versé)`}.`, `At equivalence the amounts match the equation${r === 1 ? ": C × V = C' × V'" : `: n(unknown) = ${r} × n(added)`}.`), `C = ${r === 1 ? "" : `${r} × `}${chiffres(cT)} × ${chiffres(vE.v * 1e6)} ÷ ${chiffres(v0.v * 1e6)} = ${chiffres(x)} mol/L`], /(trompe|conforme)/.test(s.pq));
};
const alcane: Solveur = (s) => {
  if (!/formule (brute|moleculaire)|molecular formula/.test(s.pq)) return null;
  const t = `${s.pe} ${s.pq}`, fam = /alcanes?\b|alkane/.test(t) ? "alcane" : /alcenes?\b|alkene/.test(t) ? "alcene" : /alcynes?\b|alkyne/.test(t) ? "alcyne" : /(mono)?alcools?\b|alcohol/.test(t) ? "alcool" : null; if (!fam) return null;
  const d = /densite[^.]{0,60}?(?:d\s*=|de|est|:|=)\s*(\d+(?:[.,]\d+)?)/.exec(t), g = prendre(G(s), { dim: "g/mol", sym: /^M(_?A)?$/, mots: /(masse molaire|molar mass)/ }), M = d ? 29 * Number(d[1]!.replace(",", ".")) : g?.v; if (!M) return null;
  const [k, h, o] = fam === "alcane" ? [2, 2, 0] : fam === "alcene" ? [0, 0, 0] : fam === "alcyne" ? [-2, -2, 0] : [18, 2, 1], n = (M - k) / 14, N = Math.round(n); if (N < 1 || Math.abs(n - N) > 0.06) return null;
  const f = `C${N > 1 ? N : ""}H${2 * N + h}${o ? "O" : ""}`;
  return R(fam === "alcane" ? "c-alcanes" : fam === "alcool" ? "c-alcools" : "c-alcenes", joli(f), [d ? s.t(`M = 29 × d = 29 × ${d[1]} ≈ ${chiffres(M)} g/mol`, `M = 29 × d ≈ ${chiffres(M)} g/mol`) : "", s.t(`Formule générale : CₙH₂ₙ${h > 0 ? "₊₂" : h < 0 ? "₋₂" : ""}${o ? "O" : ""}, de masse molaire 14n${k > 0 ? ` + ${k}` : k < 0 ? ` − ${-k}` : ""}.`, `General formula CₙH₂ₙ${h > 0 ? "₊₂" : h < 0 ? "₋₂" : ""}${o ? "O" : ""}, molar mass 14n${k > 0 ? ` + ${k}` : k < 0 ? ` − ${-k}` : ""}.`), `n = (${chiffres(M)}${k > 0 ? ` − ${k}` : k < 0 ? ` + ${-k}` : ""}) ÷ 14 ≈ ${N}`, joli(f)]);
};
const faraday: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`; if (!/(masse|mass)/.test(s.pq) || !/(courant|current|intensite)/.test(t)) return null;
  const g = G(s), I = prendre(g, { dim: "A" }), d = prendre(g, { dim: "s" }), F = prendre(g, { dim: "C/mol" })?.v ?? 96500, me = corpsDans(s.pq).filter((x) => /^(Zn|Cu|Ag|Fe|Al|Pb|Mg)$/.test(x)), z: Record<string, number> = { Zn: 2, Cu: 2, Ag: 1, Al: 3, Pb: 2, Mg: 2 }; if (!I || !d || me.length !== 1 || !z[me[0]!]) return null;
  const el = me[0]!, M = molaire(el, `${s.e}\n${s.q}`)!.M, m = (I.v * d.v * M) / (z[el]! * F);
  return R("c-faraday", `m = ${chiffres(m)} g`, [`Q = I × t = ${chiffres(I.v)} × ${chiffres(d.v, 5)} = ${chiffres(I.v * d.v, 5)} C`, s.t(`Chaque atome de ${joli(el)} échange ${z[el]} électron${z[el]! > 1 ? "s" : ""} : m = Q × M ÷ (${z[el]} × F).`, `Each ${joli(el)} atom exchanges ${z[el]} electron${z[el]! > 1 ? "s" : ""}: m = Q × M ÷ (${z[el]} × F).`), `m = ${chiffres(I.v * d.v, 5)} × ${chiffres(M)} ÷ (${z[el]} × ${chiffres(F, 5)}) = ${chiffres(m)} g`]);
};

// ───────── atomes et noyaux ─────────

/** ³⁵₁₇Cl, « A = 35, Z = 17 », « fluor 19 (Z = 9) ». */
function nucleide(t: string): { A: number; Z: number; X: string } | null {
  const o = [...t.matchAll(/\^\(?(\d{1,3})\)?_\(?(\d{1,3})\)?\s*([A-Z][a-z]?)(?![a-z])/g), ...t.matchAll(/(?<![\d/])(\d{1,3})\s*\/\s*(\d{1,3})\s*([A-Z][a-z]?)(?![a-z])/g)].map((m) => ({ A: Number(m[1]), Z: Number(m[2]), X: m[3]! })).filter((n) => EL[n.Z - 1] === n.X && n.A >= n.Z);
  if (new Set(o.map((x) => `${x.A}${x.X}`)).size === 1) return o[0]!;
  const z = /\bZ\s*=\s*(\d+)/.exec(t), a = /\bA\s*=\s*(\d+)/.exec(t); return !o.length && z && a && EL[Number(z[1]) - 1] ? { A: Number(a[1]), Z: Number(z[1]), X: EL[Number(z[1]) - 1]! } : null;
}
const couche = (Z: number) => { const o: number[] = []; let r = Z; for (const c of [2, 8, 8, 2]) { if (r <= 0) break; o.push(Math.min(c, r)); r -= c; } return r > 0 ? null : o; };
const atome: Solveur = (s) => {
  const T = `${s.e}\n${s.q}`, n = nucleide(T);
  if (n && /(composition|protons?.*neutrons?|constitution|nombre de (protons|neutrons)|number of (protons|neutrons))/.test(s.pq)) return R("m-noyau", s.t(`${n.Z} protons et ${n.A - n.Z} neutrons`, `${n.Z} protons and ${n.A - n.Z} neutrons`), [s.t(`Z = ${n.Z} : nombre de protons. A = ${n.A} : protons et neutrons ensemble.`, `Z = ${n.Z}: protons. A = ${n.A}: protons and neutrons together.`), `N = A − Z = ${n.A} − ${n.Z} = ${n.A - n.Z}`]);
  const zz = n?.Z ?? (() => { const m = [...T.matchAll(/\bZ\s*=\s*(\d+)/g)]; return new Set(m.map((x) => x[1])).size === 1 ? Number(m[0]![1]) : null; })(); if (!zz || zz > 20) return null;
  const c = couche(zz), X = EL[zz - 1]!; if (!c) return null;
  const f = c.map((k, i) => `(${"KLMN"[i]})${[...String(k)].map((d) => EXP[Number(d)]).join("")}`).join(" "), v = c[c.length - 1]!, gr = zz === 2 ? 18 : v <= 2 ? v : v + 10;
  if (/(quel ion|\bion\b|donne-t-il)/.test(s.pq)) { if (v === 8 || zz === 2 || v === 4) return null; const ch = v <= 3 ? v : v - 8, a = Math.abs(ch), i = `${X}${a > 1 ? EXP[a] : ""}${ch > 0 ? "⁺" : "⁻"}`; return R("c-ions", i, [f, s.t(`Il a ${v} électron${v > 1 ? "s" : ""} externe${v > 1 ? "s" : ""} : il ${ch > 0 ? "perd" : "gagne"} ${a} électron${a > 1 ? "s" : ""} pour avoir une couche externe complète.`, `It has ${v} outer electron${v > 1 ? "s" : ""}: it ${ch > 0 ? "loses" : "gains"} ${a} to get a full outer shell.`), i]); }
  if (/(structure electronique|formule electronique|configuration electronique|electron(ic)? (configuration|structure|arrangement)|repartition)/.test(s.pq)) { const pos = /(period|groupe|group|place|position)/.test(s.pq); return R(pos ? "c-tableau-place" : "c-couches", `${f}${pos ? s.t(` ; période ${c.length}, groupe ${gr}`, `; period ${c.length}, group ${v <= 2 ? v : v === 8 ? 0 : v}`) : ""}`, [s.t(`${zz} électrons : la couche K en contient 2 au plus, L et M se remplissent jusqu'à 8.`, `${zz} electrons: K holds at most 2, L and M fill up to 8.`), f, pos ? s.t(`${c.length} couches occupées : période ${c.length}. ${v} électron${v > 1 ? "s" : ""} externe${v > 1 ? "s" : ""} : groupe ${gr}${gr > 2 ? ` (colonne ${v} du tableau réduit)` : ""}.`, `${c.length} shells: period ${c.length}. ${v} outer electron${v > 1 ? "s" : ""}: group ${v}.`) : ""], /(lewis|schema)/.test(s.pq)); }
  return null;
};
const NOMS_EL: Record<string, [string, number]> = { iode: ["I", 53], iodine: ["I", 53], cobalt: ["Co", 27], cesium: ["Cs", 55], caesium: ["Cs", 55], strontium: ["Sr", 38], carbone: ["C", 6], carbon: ["C", 6], polonium: ["Po", 84], radium: ["Ra", 88], uranium: ["U", 92], thorium: ["Th", 90], radon: ["Rn", 86], plutonium: ["Pu", 94], phosphore: ["P", 15], phosphorus: ["P", 15], potassium: ["K", 19], bismuth: ["Bi", 83], plomb: ["Pb", 82], lead: ["Pb", 82], americium: ["Am", 95], sodium: ["Na", 11], technetium: ["Tc", 43], tritium: ["H", 1] };
const ex = (x: number) => [...String(x)].map((c) => (c === "-" ? "⁻" : EXP[Number(c)])).join(""), inn = (x: number) => [...String(x)].map((c) => (c === "-" ? "₋" : IND[Number(c)])).join("");
const noyau = (A: number, Z: number, X: string) => `${ex(A)}${inn(Z)}${X}`;
const desintegration: Solveur = (s) => {
  if (!/(desintegr|nuclear equation|equation (de la )?(reaction )?nucleaire|equation .*(radioactiv|desint)|decay)/.test(s.pq) || !/(equation|complet|complete|ecri|write)/.test(s.pq) || /(enonc|loi|law|constante|activite)/.test(s.pq)) return null;
  const T = `${s.e}\n${s.q}`, t = plat(T);
  // Équation à trou : « 234/90 Th → … Pa + 0/−1 e ».
  const tr = /(\d+)\s*[/_]\s*(\d+)\s*([A-Z][a-z]?)\s*(?:→|-+>)\s*(?:…|\.{2,}|_+|\?)\s*([A-Z][a-z]?)\s*\+\s*(\d+)\s*\/\s*(-?\d+)\s*([A-Za-zαβ]+)/.exec(s.q);
  if (tr) { const A = Number(tr[1]) - Number(tr[5]), Z = Number(tr[2]) - Number(tr[6]); if (EL[Z - 1] !== tr[4]) return null; return R("m-desintegration", `${noyau(Number(tr[1]), Number(tr[2]), tr[3]!)} → ${noyau(A, Z, tr[4]!)} + ${noyau(Number(tr[5]), Number(tr[6]), tr[7]!)}`, [s.t("Le nombre de masse et la charge se conservent.", "Mass number and charge are conserved."), `A : ${tr[1]} = ${A} + ${tr[5]}`, `Z : ${tr[2]} = ${Z} + (${tr[6]})`]); }
  const b = /(β\s*\^?\(?-|beta (moins|minus)|emetteur beta\b|β-)/.test(t), p = /(β\s*\^?\(?\+|beta plus|positon)/.test(t), a = /(emetteur α|emetteur alpha|radioacti\w+ (α|alpha)|desintegration (α|alpha)|alpha (particle|emitter|decay)|particule (α|alpha))/.test(t); if ([a, b, p].filter(Boolean).length !== 1) return null;
  const nm = new RegExp(`\\b(${Object.keys(NOMS_EL).join("|")})[ -](\\d{1,3})\\b`).exec(plat(s.q)) ?? new RegExp(`\\b(${Object.keys(NOMS_EL).join("|")})[ -](\\d{1,3})\\b`).exec(t), n0 = nucleide(s.q) ?? nucleide(T), n = nm ? { A: Number(nm[2]), Z: NOMS_EL[nm[1]!]![1], X: NOMS_EL[nm[1]!]![0] } : n0; if (!n) return null;
  const A = a ? n.A - 4 : n.A, Z = a ? n.Z - 2 : b ? n.Z + 1 : n.Z - 1, X = EL[Z - 1]; if (!X) return null;
  const part = a ? noyau(4, 2, "He") : b ? noyau(0, -1, "e") : noyau(0, 1, "e");
  return R("m-desintegration", `${noyau(n.A, n.Z, n.X)} → ${noyau(A, Z, X)} + ${part}`, [s.t("Lois de Soddy : le nombre de masse A et la charge Z se conservent.", "Mass number A and charge Z are conserved."), s.t(`Particule émise : ${part}. Le noyau fils a A = ${A} et Z = ${Z} : c'est ${X}.`, `Emitted particle: ${part}. The daughter has A = ${A} and Z = ${Z}: ${X}.`)]);
};
export const NUCLEAIRE: readonly Solveur[] = [desintegration, atome];
export const CHIMIE: readonly Solveur[] = [demiS, redoxS, precipites, atome, alcane, equationS, dosage, faraday, ph, masseMolaire, stoechio, moles, volumeGaz, etiquette, solutions, desintegration];
