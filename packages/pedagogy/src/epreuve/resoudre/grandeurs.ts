/** Lecture des grandeurs d'un énoncé de physique ou de chimie : valeur, unité, symbole, mots voisins. */
import { type Sujet } from "../extraire";
import { plat } from "../texte";

export type Dim = string;
export type Grandeur = { v: number; dim: Dim; sym: string; avant: string; apres: string; txt: string; ou: "q" | "e"; phrase: number };

/** [motif, dimension, facteur vers l'unité de base, décalage]. Les plus longs d'abord. */
const U: readonly (readonly [string, Dim, number, number?])[] = [
  ["g\\s*(?:/|\\.)\\s*mol(?:\\^\\(?-1\\)?)?", "g/mol", 1], ["L\\s*(?:/|\\.)\\s*mol(?:\\^\\(?-1\\)?)?", "L/mol", 1], ["l/mol", "L/mol", 1], ["dm\\^3/mol", "L/mol", 1],
  ["mol\\s*(?:/|\\.)\\s*(?:L|l|dm\\^3)(?:\\^\\(?-1\\)?)?", "mol/L", 1], ["mol/dm\\^3", "mol/L", 1], ["mmol/L", "mol/L", 1e-3], ["g\\s*(?:/|\\.)\\s*(?:L|l|dm\\^3)(?:\\^\\(?-1\\)?)?", "g/L", 1], ["mg/L", "g/L", 1e-3],
  ["J\\s*/?\\s*\\(?\\s*kg\\s*[.·/ ]?\\s*(?:K|°C)\\)?", "J/kgK", 1], ["J\\s*[·.]?\\s*kg\\^\\(?-1\\)?\\s*[·.]?\\s*(?:K|°C)\\^\\(?-1\\)?", "J/kgK", 1], ["J\\s*[/·.]\\s*(?:K|°C)(?:\\^\\(?-1\\)?)?", "J/K", 1], ["J\\s*[·.]\\s*s", "Js", 1], ["kJ/kg", "J/kg", 1e3], ["J/kg", "J/kg", 1], ["C/mol", "C/mol", 1], ["C\\s*[·.]?\\s*mol\\^\\(?-1\\)?", "C/mol", 1],
  ["[ΩΩ]\\s*[·.]?\\s*m(?![a-zA-Z])", "ohmm", 1], ["noyaux", "noyaux", 1], ["nuclei", "noyaux", 1],
  ["kg\\s*/\\s*m\\^3", "kg/m3", 1], ["kg\\s*[·.]?\\s*m\\^\\(?-3\\)?", "kg/m3", 1], ["g\\s*/\\s*cm\\^3", "kg/m3", 1000], ["kg/dm\\^3", "kg/m3", 1000], ["kg/L", "kg/m3", 1000],
  ["N\\s*/\\s*kg", "g", 1], ["N\\s*[·.]\\s*kg\\^\\(?-1\\)?", "g", 1], ["m\\s*/\\s*s\\^2", "acc", 1], ["m\\s*[·.]?\\s*s\\^\\(?-2\\)?", "acc", 1], ["N\\s*/\\s*m(?!\\^)", "N/m", 1], ["N\\s*[·.]\\s*m\\^\\(?-1\\)?", "N/m", 1], ["N\\s*/\\s*cm", "N/m", 100], ["V/m", "V/m", 1],
  ["km\\s*/\\s*h", "vit", 1 / 3.6], ["m\\s*/\\s*s(?!\\^)", "vit", 1], ["m\\s*[·.]?\\s*s\\^\\(?-1\\)?", "vit", 1], ["cm/s", "vit", 0.01], ["km/s", "vit", 1000], ["rad/s", "rad/s", 1],
  ["tr\\s*/\\s*min", "tr/min", 1], ["tours?\\s*(?:/|par)\\s*min(?:ute)?", "tr/min", 1], ["rpm", "tr/min", 1], ["dents", "dents", 1], ["teeth", "dents", 1], ["spires", "spires", 1], ["turns", "spires", 1],
  ["kWh", "J", 3.6e6], ["MWh", "J", 3.6e9], ["Wh", "J", 3600], ["MeV", "eV", 1e6], ["eV", "eV", 1], ["MJ", "J", 1e6], ["kJ", "J", 1e3], ["mJ", "J", 1e-3], ["J", "J", 1], ["MW", "W", 1e6], ["kW", "W", 1e3], ["mW", "W", 1e-3], ["W", "W", 1],
  ["kV", "V", 1e3], ["mV", "V", 1e-3], ["V", "V", 1], ["mA", "A", 1e-3], ["[µμ]A", "A", 1e-6], ["A", "A", 1], ["k\\s?[ΩΩ]", "ohm", 1e3], ["[ΩΩ]", "ohm", 1], ["ohms?", "ohm", 1], ["[µμ]F", "F", 1e-6], ["nF", "F", 1e-9], ["pF", "F", 1e-12], ["mT", "T", 1e-3], ["T(?![a-z])", "T", 1], ["mH", "H", 1e-3], ["[µμ]H", "H", 1e-6], ["H(?![a-zA-Z0-9_^+₂])", "H", 1], ["mWb", "Wb", 1e-3], ["Wb", "Wb", 1],
  ["kHz", "Hz", 1e3], ["MHz", "Hz", 1e6], ["GHz", "Hz", 1e9], ["Hz", "Hz", 1], ["kBq", "Bq", 1e3], ["MBq", "Bq", 1e6], ["GBq", "Bq", 1e9], ["Bq", "Bq", 1], ["[µμ]C", "C", 1e-6], ["nC", "C", 1e-9], ["mC", "C", 1e-3], ["C(?![a-z])", "C", 1],
  ["kPa", "Pa", 1e3], ["hPa", "Pa", 100], ["Pa", "Pa", 1], ["bars?", "Pa", 1e5], ["atm", "Pa", 101325], ["cmHg", "cmHg", 1], ["mmHg", "cmHg", 0.1], ["kN", "N", 1e3], ["mN", "N", 1e-3], ["N\\s*[·.]?\\s*m(?![a-z/])", "Nm", 1], ["N(?![a-zA-Z])", "N", 1],
  ["°\\s?C", "temp", 1], ["degres? celsius", "temp", 1], ["K(?![a-z])", "K", 1], ["dioptries?", "delta", 1], ["δ", "delta", 1], ["°(?!\\s?C)", "deg", 1],
  ["mol(?:es?)?(?!\\s*[\\^/])", "mol", 1], ["mmol", "mol", 1e-3],
  ["km\\^2", "m2", 1e6], ["cm\\^2", "m2", 1e-4], ["mm\\^2", "m2", 1e-6], ["dm\\^2", "m2", 1e-2], ["m\\^2", "m2", 1], ["cm\\^3", "m3", 1e-6], ["dm\\^3", "m3", 1e-3], ["mm\\^3", "m3", 1e-9], ["m\\^3", "m3", 1], ["mL", "m3", 1e-6], ["ml", "m3", 1e-6], ["cL", "m3", 1e-5], ["cl", "m3", 1e-5], ["L(?![a-z])", "m3", 1e-3], ["litres?", "m3", 1e-3], ["l(?![a-zA-Zé'])", "m3", 1e-3],
  ["km", "m", 1e3], ["cm", "m", 1e-2], ["mm", "m", 1e-3], ["[µμ]m", "m", 1e-6], ["nm", "m", 1e-9], ["dm", "m", 0.1], ["metres?", "m", 1], ["kg", "kg", 1], ["mg", "kg", 1e-6], ["tonnes?", "kg", 1e3], ["g(?![a-zA-Zé])", "kg", 1e-3],
  ["heures?", "s", 3600], ["hours?", "s", 3600], ["minutes?", "s", 60], ["min", "s", 60], ["jours?", "s", 86400], ["days?", "s", 86400], ["semaines?", "s", 604800], ["weeks?", "s", 604800], ["ans?", "s", 31557600], ["annees?", "s", 31557600], ["years?", "s", 31557600], ["ms", "s", 1e-3], ["h(?![a-zé])", "s", 3600], ["seconde?s?", "s", 1], ["s(?![a-zé'])", "s", 1], ["m(?![a-zA-Zé'])", "m", 1],
  ["%", "%", 0.01], ["F\\s?CFA", "fr", 1], ["FCFA", "fr", 1], ["francs?", "fr", 1], ["frs", "fr", 1], ["F(?![a-zA-Z])", "fr", 1],
];
const UN = U.map(([m]) => m).join("|");
const RE = new RegExp(`(?:([A-Za-zΔρλθηωτ][A-Za-z_'0-9]{0,4}|\\([A-Z]\\))\\s*=\\s*)?(-?\\d+(?:[.,]\\d+)?)(?:\\s*[×x·.]\\s*10\\^\\(?(-?\\d+)\\)?)?\\s*(${UN})(?![a-zA-Zéè])`, "g");
const UX = U.map(([m, d, k]) => ({ re: new RegExp(`^(?:${m})$`), d, k }));

export function grandeurs(s: Sujet): Grandeur[] {
  const out: Grandeur[] = [];
  let phrase = 0;
  for (const [ou, txt] of [["e", s.e], ["q", s.q]] as const) for (const ph of txt.split(/(?<=[.?!;])\s+|\n/)) {
    phrase++;
    const p = ph.replace(/(\d)\s*°\s*([Cc])\b/g, "$1 °C").replace(/(?<![\d.,A-Za-z_])(\d{1,3}(?: \d{3})*) (?=\d{3}(?!\d))/g, (x) => x.replace(/ /g, "")).replace(/(?<![×x*·.,\d]\s*)(?<![\d.,])10\^\(?(-?\d+)\)?/g, "1 × 10^($1)");
    for (const m of p.matchAll(RE)) {
      const u = UX.find((x) => x.re.test(m[4]!)); if (!u) continue;
      // « l'eau à 1 mol » : le signe moins collé à une plage « 2-5 cm » n'est pas un signe.
      const v = Number(m[2]!.replace(",", ".")) * 10 ** Number(m[3] ?? 0) * u.k;
      out.push({ v: Number(v.toPrecision(12)), dim: u.d, sym: (m[1] ?? "").replace(/[()]/g, ""), avant: plat(p.slice(Math.max(0, m.index - 55), m.index)), apres: plat(p.slice(m.index + m[0].length, m.index + m[0].length + 45)), txt: m[0].trim(), ou, phrase });
    }
  }
  return out;
}

export type Cherche = { dim: Dim | readonly Dim[]; sym?: RegExp; mots?: RegExp; sauf?: RegExp; apres?: RegExp };
/** Une grandeur sans ambiguïté, ou null. La question passe avant l'énoncé. */
export function prendre(g: readonly Grandeur[], c: Cherche): Grandeur | null {
  const ds = typeof c.dim === "string" ? [c.dim] : c.dim;
  const tous = g.filter((x) => ds.includes(x.dim) && !(c.sauf && (c.sauf.test(x.avant.slice(-32)) || c.sauf.test(x.apres.slice(0, 18)))));
  const seul = (l: Grandeur[]) => (l.length && new Set(l.map((x) => x.v)).size === 1 ? l[0]! : null);
  // La célérité de la lumière, donnée en tête d'épreuve, n'est pas la vitesse d'un mobile.
  if (ds.includes("vit") && !(c.sym?.test("c") ?? false)) for (let i = tous.length - 1; i >= 0; i--) if (tous[i]!.v > 2.9e8) tous.splice(i, 1);
  const q = tous.filter((x) => x.ou === "q");
  // Un symbole ou un mot voisin désigne la grandeur bien mieux que sa seule unité, où qu'elle soit.
  if (c.sym) for (const l of [q, tous]) { const r = seul(l.filter((x) => c.sym!.test(x.sym))); if (r) return r; }
  if (c.mots || c.apres) for (const l of [q, tous]) { const r = seul(l.filter((x) => (c.mots?.test(x.avant.slice(-38)) ?? false) || (c.apres?.test(x.apres.slice(0, 26)) ?? false))); if (r) return r; }
  for (const l of [q, tous]) { const r = seul(l.filter((x) => !x.sym || !c.sym || c.sym.test(x.sym))); if (r) return r; }
  return null;
}

/** 3 chiffres significatifs, notation scientifique pour les valeurs extrêmes. */
export function chiffres(x: number, n = 3): string {
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e5 && Number.isInteger(Number(x.toPrecision(n))) && a < 1e7) return Number(x.toPrecision(Math.max(n, 5))).toLocaleString("fr-FR").replace(/[\u202f\u00a0]/g, " ").replace("-", "−");
  if (a >= 1e5 || a < 1e-3) { const [m, e] = x.toExponential(n - 1).split("e") as [string, string]; return `${Number(m).toString().replace(".", ",").replace("-", "−")} × 10${[...String(Number(e))].map((c) => (c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)])).join("")}`; }
  const r = Number(a >= 1000 ? x.toPrecision(Math.max(n, 5)) : x.toPrecision(n));
  return r.toLocaleString("fr-FR", { maximumFractionDigits: 8 }).replace(/[\u202f\u00a0]/g, " ").replace("-", "−");
}
