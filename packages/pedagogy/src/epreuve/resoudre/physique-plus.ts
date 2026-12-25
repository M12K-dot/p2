/** Physique : situations à plusieurs étapes que les lois simples ne couvrent pas. */
import type { Solveur, Sujet } from "../extraire";
import { type Grandeur, chiffres, grandeurs, prendre } from "./grandeurs";
import { R, brut, tout } from "./maths-college";

const D2R = Math.PI / 180;
const c = chiffres;
const un = (l: Grandeur[]) => (l.length && new Set(l.map((x) => x.v)).size === 1 ? l[0]! : null);
const nomR = (x: string) => /^R_?(\d|[a-z])?$/.exec(x);

/** Circuits : équivalente, courant principal, courant de branche, tensions. */
const circuit: Solveur = (s) => {
  const t = tout(s), T = brut(s), G = grandeurs(s), r = G.find((x) => x.dim === "ohm" && (x.sym === "r" || /(interne|internal)[^.;]{0,20}$/.test(x.avant)))?.v ?? 0;
  const Rs = new Map<string, number>(); for (const x of G) { const m = x.dim === "ohm" && nomR(x.sym); if (m) Rs.set(m[1] ?? "", x.v); }
  if (!Rs.size || Rs.has("") && Rs.size > 1) { const l = G.filter((x) => x.dim === "ohm" && x.sym !== "r" && !/(interne|internal)/.test(x.avant)); if (l.length < 2 || Rs.size) return null; l.forEach((x, i) => Rs.set(String(i + 1), x.v)); }
  if (Rs.size < 2 || Rs.size > 3) return null;
  const par = /(en (?:parallele|derivation)|in parallel)/, ser = /(en serie|in series)/, V = [...Rs.values()], noms = [...Rs.keys()]; let Re: number, branche: string[] = [], et: string[] = [];
  const P = (l: number[]) => 1 / l.reduce((a, x) => a + 1 / x, 0), S = (l: number[]) => l.reduce((a, x) => a + x, 0);
  const lig = s.l === "en" ? "1/Re = " : "1/Re = ";
  if (par.test(t) && !ser.test(t.replace(/(ampere|volt)metre[^.;]*en (serie|derivation)/g, ""))) { Re = P(V); branche = noms; et = [s.t("En dérivation, les inverses des résistances s'ajoutent.", "In parallel, the reciprocals add up."), `${lig}${V.map((x) => `1/${c(x)}`).join(" + ")}`, `Re = ${c(Re)} Ω`]; }
  else if (ser.test(t) && !par.test(t)) { Re = S(V); et = [s.t("En série, les résistances s'ajoutent.", "In series, resistances add up."), `Re = ${V.map((x) => c(x)).join(" + ")} = ${c(Re)} Ω`]; }
  else if (Rs.size === 3 && ser.test(t) && par.test(t)) {
    // « R₁ en série avec l'association en parallèle de R₂ et R₃ »
    const m = /R_?(\d)[^.;]{0,60}?(?:en s[ée]rie|in series)[^.;]{0,90}?R_?(\d)\s*(?:[^.;R]{0,20})(?:et|and|\/\/|,)\s*(?:de\s+)?R_?(\d)/.exec(T), n = /R_?(\d)\s*[^.;R]{0,25}(?:et|and)\s*(?:de\s+)?R_?(\d)[^.;]{0,40}?(?:en (?:parall[èe]le|d[ée]rivation)|in parallel)/.exec(T), pr = n ? [n[1]!, n[2]!] : m ? [m[2]!, m[3]!] : null; if (!pr || pr[0] === pr[1]) return null;
    const seul = noms.find((x) => !pr.includes(x))!, p = P(pr.map((x) => Rs.get(x)!)); branche = pr; Re = Rs.get(seul)! + p; et = [`1/R' = 1/${c(Rs.get(pr[0]!)!)} + 1/${c(Rs.get(pr[1]!)!)}, R' = ${c(p)} Ω`, `Re = R${seul} + R' = ${c(Rs.get(seul)!)} + ${c(p)} = ${c(Re)} Ω`];
  } else return null;
  if (/(resistance (equivalente|totale)|equivalente|equivalent|effective|combined|total resistance)/.test(s.pq) && !/(intensite|current)/.test(s.pq)) return R("e-association", `Re = ${c(Re)} Ω`, et);
  const U = un(G.filter((x) => x.dim === "V" && !/(voltmetre|voltmeter)/.test(x.avant))); if (!U) return null; const I = U.v / (Re + r), nr = /R_?(\d)/.exec(s.q)?.[1];
  et.push(r ? `I = E ÷ (Re + r) = ${c(U.v)} ÷ (${c(Re)} + ${c(r)}) = ${c(I)} A` : `I = U ÷ Re = ${c(U.v)} ÷ ${c(Re)} = ${c(I)} A`);
  const Ub = I * (Rs.size === branche.length ? Re : branche.length ? P(branche.map((x) => Rs.get(x)!)) : 0);
  if (/(intensite|courant|current)/.test(s.pq) && !/(tension|voltage|puissance)/.test(s.pq)) {
    if (nr && branche.includes(nr)) { const i = Ub / Rs.get(nr)!; return R("e-ohm", `I${nr} = ${c(i)} A`, [...et, s.t(`Tension aux bornes des branches : ${c(Ub)} V.`, `Voltage across the branches: ${c(Ub)} V.`), `I${nr} = ${c(Ub)} ÷ ${c(Rs.get(nr)!)} = ${c(i)} A`]); }
    if (/(chaque|each|dans R|branches)/.test(s.pq) && branche.length) { const l = branche.map((x) => `I${x} = ${c(Ub / Rs.get(x)!)} A`); return R("e-ohm", l.join(" ; "), [...et, ...l]); }
    return R("e-ohm", `I = ${c(I)} A`, et);
  }
  if (/(tension|voltage|potential difference|p\.?d\b)/.test(s.pq) && nr && Rs.has(nr)) { const u = branche.includes(nr) ? Ub : I * Rs.get(nr)!; return R("e-ohm", `U${nr} = ${c(u)} V`, [...et, branche.includes(nr) ? s.t("Des dipôles en dérivation ont la même tension.", "Components in parallel share the same voltage.") : `U${nr} = R${nr} × I = ${c(Rs.get(nr)!)} × ${c(I)}`, `U${nr} = ${c(u)} V`]); }
  return null;
};
/** Mélanges : température finale, chaleur massique d'un métal, capacité du calorimètre. */
const melange: Solveur = (s) => {
  const t = tout(s); if (!/(calorimetr|melange|mixed|plong|verse|pour(ed|s)|dropped|equilibre thermique|introduit|ajoute)/.test(t)) return null;
  const G = grandeurs(s), m = G.filter((x) => x.dim === "kg"), th = G.filter((x) => x.dim === "temp"), cap = un(G.filter((x) => x.dim === "J/K"))?.v ?? 0, cs = G.filter((x) => x.dim === "J/kgK"); if (m.length < 1) return null;
  const ce = (cs.find((x) => /(eau|water)/.test(`${x.avant.slice(-34)} ${x.apres.slice(0, 14)}`)) ?? null)?.v ?? (/(eau|water)/.test(t) ? 4180 : NaN), eau = m.filter((x) => /^\s*(d'eau|of (hot |cold |warm )?water|d'eau (froide|chaude))/.test(x.apres) || /(eau|water)[^.;]{0,18}$/.test(x.avant)), autre = m.filter((x) => !eau.includes(x));
  const tf = th.find((x) => /(stabilis|finale?|equilibre|final|melange|devient|atteint|s'etablit)[^.;]{0,26}$/.test(x.avant)), init = th.filter((x) => x !== tf); if (init.length !== 2) return null;
  const [a, b] = [...init].sort((x, y) => x.v - y.v) as [Grandeur, Grandeur]; const metal = /(metal|bloc|solide|cuivre|fer|plomb|aluminium|copper|iron|lead|block|zinc|laiton)/.test(t);
  if (eau.length === 1 && autre.length === 1 && metal) {
    const M = autre[0]!, E = eau[0]!; // l'eau est à la température la plus basse, sauf mention contraire
    const cm = cs.find((x) => x.v !== ce)?.v, C = E.v * ce + cap;
    if (tf && /(quantite de chaleur|chaleur recue|heat (gained|received|absorbed)|energie recue|cedee|lost)/.test(s.pq) && !/massique du|specific heat/.test(s.pq)) { const q = C * (tf.v - a.v); return R("t-calorimetrie", `Q = ${c(q, 4)} J`, [s.t(`L'eau${cap ? " et le calorimètre s'échauffent" : " s'échauffe"} de ${c(a.v)} °C à ${c(tf.v)} °C.`, `The water${cap ? " and calorimeter warm" : " warms"} from ${c(a.v)} °C to ${c(tf.v)} °C.`), cap ? "Q = (m × c + C) × Δθ" : "Q = m × c × Δθ", `Q = (${c(E.v)} × ${c(ce, 4)}${cap ? ` + ${c(cap)}` : ""}) × ${c(tf.v - a.v)} = ${c(q, 4)} J`]); }
    if (tf && !cm && /(massique|specific heat)/.test(s.pq)) { const q = C * (tf.v - a.v), x = q / (M.v * (b.v - tf.v)); if (!(x > 0)) return null; return R("t-calorimetrie", `c = ${c(x)} J/(kg·K)`, [s.t("Le système est isolé : la chaleur cédée par le métal est reçue par le reste.", "The system is isolated: heat lost by the metal = heat gained by the rest."), `${s.t("Chaleur reçue", "Heat gained")} : ${c(q, 4)} J`, `c = ${c(q, 4)} ÷ (${c(M.v)} × (${c(b.v)} − ${c(tf.v)})) = ${c(x)} J/(kg·K)`]); }
    if (!tf && cm && /(temperature (finale|d'equilibre)|final temperature|temperature du melange)/.test(s.pq)) { const x = (C * a.v + M.v * cm * b.v) / (C + M.v * cm); return R("t-melange", `θ = ${c(x)} °C`, [s.t("Chaleur cédée = chaleur reçue.", "Heat lost = heat gained."), `θ = ${c(x)} °C`]); }
    return null;
  }
  if (m.length === 2 && !autre.length && !tf && /(temperature)/.test(s.pq) && !metal) {
    const ma = m.reduce((x, y) => (Math.abs(y.phrase - a.phrase) < Math.abs(x.phrase - a.phrase) ? y : x)); void ma;
    // « 200 g d'eau à 20 °C et 300 g d'eau à 80 °C » : chaque masse précède sa température.
    const i = (g: Grandeur) => t.indexOf(g.txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")), o = [...m, ...init].sort((x, y) => i(x) - i(y)); if (o[0]!.dim !== "kg" || o[1]!.dim !== "temp" || o[2]!.dim !== "kg" || o[3]!.dim !== "temp") return null;
    const [m1, t1, m2, t2] = o.map((x) => x.v) as [number, number, number, number], C = cap / ce, x = (m1 * t1 + m2 * t2 + C * t1) / (m1 + m2 + C); return R("t-melange", `θ = ${c(x)} °C`, [s.t("Chaleur cédée par l'eau chaude = chaleur reçue par l'eau froide.", "Heat lost by hot water = heat gained by cold water."), `θ = (m₁ × θ₁ + m₂ × θ₂) ÷ (m₁ + m₂)${cap ? s.t(" en comptant le calorimètre avec la première masse", " with the calorimeter counted with the first mass") : ""}`, `θ = ${c(x)} °C`]);
  }
  return null;
};
/** En = −E₀/n² : énergies, longueur d'onde d'une transition, ionisation. */
const niveaux: Solveur = (s) => {
  const T = brut(s), t = tout(s), m = /E_?\(?n\)?\s*(?:\(eV\)\s*)?=\s*-\s*\(?\s*(E_?0|\d+[.,]\d+)\s*\)?\s*\/\s*n\^2/.exec(T); if (!m) return null; const E0 = /E/.test(m[1]!) ? Number((/E_?0\s*=\s*(\d+[.,]?\d*)\s*eV/.exec(T)?.[1] ?? "13.6").replace(",", ".")) : Number(m[1]!.replace(",", ".")), E = (n: number) => -E0 / (n * n);
  const ns = [...s.q.matchAll(/n\s*=\s*(\d+)/g)].map((x) => Number(x[1])), prec = [...s.e.matchAll(/n\s*=\s*(\d+)/g)].map((x) => Number(x[1])), ev = 1.6e-19, h = 6.63e-34, cc = 3e8;
  if (/(ionisation|ionization)/.test(s.pq)) return R("m-niveaux", `${c(E0)} eV`, [s.t("Ioniser, c'est faire passer l'électron du niveau fondamental n = 1 à l'infini, où E = 0.", "Ionising takes the electron from n = 1 to infinity, where E = 0."), `E = 0 − E₁ = ${c(E0)} eV`]);
  if (/(longueur d'onde|wavelength|frequence|energie du photon|energy of the photon)/.test(s.pq)) {
    let [a, b] = [Math.max(...ns), Math.min(...ns)]; if (ns.length === 1) { const p = new Set(prec.filter((x) => x !== ns[0])); if (/(fondamental|ground state)/.test(s.pq)) { a = Math.max(ns[0]!, 1); b = 1; } else if (p.size === 1) { a = Math.max(ns[0]!, [...p][0]!); b = Math.min(ns[0]!, [...p][0]!); } else return null; } if (!(a > b) || !Number.isFinite(a)) return null;
    const d = E(a) - E(b), l = (h * cc) / (d * ev), et = [`ΔE = E${a} − E${b} = ${c(E(a))} − (${c(E(b))}) = ${c(d)} eV`]; if (/(energie du photon|energy of the photon)/.test(s.pq)) return R("m-niveaux", `${c(d)} eV`, et); if (/frequence/.test(s.pq)) return R("m-niveaux", `ν = ${c((d * ev) / h)} Hz`, [...et, "ν = ΔE ÷ h"]);
    return R("m-niveaux", `λ ≈ ${c(l)} m`, [...et, "λ = h × c ÷ ΔE", `λ = 6,63 × 10⁻³⁴ × 3 × 10⁸ ÷ (${c(d)} × 1,6 × 10⁻¹⁹) ≈ ${c(l)} m`, `λ ≈ ${c(l * 1e9)} nm`]);
  }
  const nn = [...new Set(ns)]; if (/(energie|energy)/.test(s.pq)) { const l = nn.length ? nn : /fondamental|ground/.test(s.pq) ? [1] : /premier etat excite|first excited/.test(s.pq) ? [2] : []; if (!l.length || l.length > 5) return null; const r = l.map((n) => `E${n} = ${c(E(n))} eV`); return R("m-niveaux", r.join(" ; "), l.map((n) => `E${n} = −${c(E0)} ÷ ${n}² = ${c(E(n))} eV`)); } void t;
  return null;
};
/** Effet photoélectrique : seuil, énergie cinétique, potentiel d'arrêt. */
const photo: Solveur = (s) => {
  const t = tout(s); if (!/(photoelectr|extraction|work function|cathode.*cellule|photocathode)/.test(t)) return null; const G = grandeurs(s), h = 6.63e-34, cc = 3e8, ev = 1.6e-19;
  const W0 = prendre(G, { dim: ["eV", "J"], mots: /(extraction|work function|w_?0|travail)/, sym: /^W/ }), l0 = prendre(G, { dim: "m", mots: /(seuil|threshold)/, sym: /^λ_?[0s]$/ }), li = prendre(G.filter((x) => x !== l0), { dim: "m", sym: /^λ/, mots: /(longueur d'onde|wavelength|radiation)/ }); const W = W0 ? (W0.dim === "eV" ? W0.v * ev : W0.v) : l0 && /seuil|threshold/.test(l0.avant) ? (h * cc) / l0.v : null; if (!W) return null;
  if (/(longueur d'onde (de )?seuil|threshold wavelength|seuil photoelectrique)/.test(s.pq)) { const l = (h * cc) / W; return R("m-photoelectrique", `λ₀ ≈ ${c(l)} m`, ["λ₀ = h × c ÷ W₀", `λ₀ ≈ ${c(l)} m`]); }
  if (/(frequence (de )?seuil|threshold frequency)/.test(s.pq)) return R("m-photoelectrique", `ν₀ ≈ ${c(W / h)} Hz`, ["ν₀ = W₀ ÷ h", `ν₀ ≈ ${c(W / h)} Hz`]);
  if (!li) return null; const Ec = (h * cc) / li.v - W; if (Ec <= 0) return null; const et = ["Ec = h × c ÷ λ − W₀", `Ec ≈ ${c(Ec)} J = ${c(Ec / ev)} eV`];
  if (/(energie cinetique|kinetic energy)/.test(s.pq)) return R("m-photoelectrique", `Ec ≈ ${c(Ec)} J`, et); if (/(vitesse|speed)/.test(s.pq)) { const v = Math.sqrt((2 * Ec) / 9.1e-31); return R("m-photoelectrique", `v ≈ ${c(v)} m/s`, [...et, "v = √(2 × Ec ÷ m)", `v ≈ ${c(v)} m/s`]); }
  if (/(potentiel d'arret|stopping potential|tension d'arret)/.test(s.pq)) return R("m-photoelectrique", `U₀ ≈ ${c(Ec / ev)} V`, [...et, "e × U₀ = Ec", `U₀ ≈ ${c(Ec / ev)} V`]); return null;
};
/** Leviers et brouettes : F₁ × d₁ = F₂ × d₂. */
const levier: Solveur = (s) => {
  const t = tout(s); if (!/(levier|brouette|lever|wheelbarrow|appui|pivot|balance|see-?saw|poutre|beam|regle|rule)/.test(t) || /(incline|cable|fil fait|angle de)/.test(t)) return null; const G = grandeurs(s), F = G.filter((x) => x.dim === "N"), m = G.filter((x) => x.dim === "kg"), d = G.filter((x) => x.dim === "m"), g = un(G.filter((x) => x.dim === "g" || x.dim === "acc"))?.v ?? 10;
  if (d.length !== 2 && d.length !== 3) return null; const D = d.filter((x) => !/(longueur|long|length)/.test(x.avant.slice(-14)) || d.length === 2); if (D.length !== 2) return null;
  const ch = F.length === 1 ? { v: F[0]!.v, p: F[0]! } : !F.length && m.length === 1 ? { v: m[0]!.v * g, p: m[0]! } : null; if (ch && /(force|effort|poids|weight)/.test(s.pq)) { // la charge est au premier bras cité
    const [a, b] = D as [Grandeur, Grandeur], v = (ch.v * a.v) / b.v; if (Math.abs(ch.p.phrase - a.phrase) > 1 && ch.p.phrase !== a.phrase) return null; return R("p-levier", `F = ${c(v)} N`, [s.t("À l'équilibre, les moments par rapport à l'axe sont égaux :", "At equilibrium the moments about the pivot are equal:"), `F × ${c(b.v)} = ${c(ch.v)} × ${c(a.v)}`, `F = ${c(v)} N`]); }
  return null;
};
/** Barre articulée tenue par un câble incliné, solide accroché à l'extrémité. */
const potence: Solveur = (s) => {
  const t = tout(s); if (!/(barre|poutre|beam|rod|tige)/.test(t) || !/(cable|fil|corde|cord|string|wire|tirant)/.test(t) || !/(tension|cable .*convient|suffi|casse|resist)/.test(s.pq)) return null; const G = grandeurs(s), a = un(G.filter((x) => x.dim === "deg")), m = un(G.filter((x) => x.dim === "kg")), g = un(G.filter((x) => x.dim === "g" || x.dim === "acc"))?.v; if (!a || !m || !g || !/(masse (est )?negligeable|negligible mass|light)/.test(t) || !/(extremite|end)/.test(t)) return null;
  const v = (m.v * g) / Math.sin(a.v * D2R), mx = un(G.filter((x) => x.dim === "N"))?.v, et = [s.t("Moments par rapport à l'articulation : T × OA × sin α = P × OA.", "Moments about the hinge: T × OA × sin α = W × OA."), `T = m × g ÷ sin α = ${c(m.v)} × ${c(g)} ÷ sin ${c(a.v)}°`, `T = ${c(v)} N`];
  if (mx && /(convient|suffi|casse|resist|suitable|break)/.test(s.pq)) return R("p-equilibre-3", s.t(`T = ${c(v)} N : ${v > mx ? "le câble ne convient pas" : "le câble convient"}, sa limite est ${c(mx)} N`, `T = ${c(v)} N: the cable is ${v > mx ? "not " : ""}suitable, its limit is ${c(mx)} N`), et); return R("p-equilibre-3", `T = ${c(v)} N`, et);
};
/** Freinage et mouvements accélérés avec une vitesse initiale. */
const cinematique: Solveur = (s) => {
  const t = tout(s); if (!/(accel|frein|brak|deceler|ralent|vitesse passe|speed (increases|decreases|changes)|s'arrete|comes to rest|a l'arret)/.test(t) || /(incline|frottement|projectile|graph|courbe|lance)/.test(t)) return null; const G = grandeurs(s), V = [...new Map(G.filter((x) => x.dim === "vit").map((x) => [x.v, x])).values()], T = un(G.filter((x) => x.dim === "s")), D = un(G.filter((x) => x.dim === "m")), arret = /(s'arrete|arret|comes? to rest|stops?\b|immobilis)/.test(t);
  let v0: number, v1: number; if (V.length === 1 && arret) { v0 = V[0]!.v; v1 = 0; } else if (V.length === 2 && /(passe de|from|de \d)/.test(t)) { v0 = V[0]!.v; v1 = V[1]!.v; } else return null; if (!T === !D) return null;
  const a = T ? (v1 - v0) / T.v : (v1 * v1 - v0 * v0) / (2 * D!.v), et = [`v₀ = ${c(v0)} m/s ; v = ${c(v1)} m/s`, T ? `a = (v − v₀) ÷ t = ${c(a)} m/s²` : `v² − v₀² = 2 × a × d, a = ${c(a)} m/s²`];
  if (/(acceleration|deceleration)/.test(s.pq) && !/(distance|duree|time)/.test(s.pq)) return R("p-mrua", `a = ${c(a)} m/s²`, et); if (T && /(distance|parcour|how far)/.test(s.pq)) { const d = ((v0 + v1) / 2) * T.v; return R("p-mrua", `d = ${c(d)} m`, [...et, `d = (v₀ + v) ÷ 2 × t = ${c(d)} m`]); } if (D && /(duree|temps|time|how long)/.test(s.pq)) { const x = (v1 - v0) / a; return R("p-mrua", `t = ${c(x)} s`, [...et, `t = (v − v₀) ÷ a = ${c(x)} s`]); }
  if (/(force)/.test(s.pq)) { const m = un(G.filter((x) => x.dim === "kg")); if (m) return R("p-newton2", `F = ${c(Math.abs(m.v * a))} N`, [...et, `F = m × |a| = ${c(m.v)} × ${c(Math.abs(a))} = ${c(Math.abs(m.v * a))} N`]); } return null;
};
/** Rendement d'une pompe ou d'un moteur ; facture d'un appareil. */
const rendement: Solveur = (s) => {
  const t = tout(s), G = grandeurs(s); if (!/(rendement|efficien|garantie)/.test(s.pq) || /(transform|pile|theorique|carnot|reaction|esterif)/.test(t)) return null;
  const Pa = un(G.filter((x) => x.dim === "W" && !/(utile|mecanique|fourni|useful|output)/.test(x.avant.slice(-30)) && !/(utile|mecanique|useful)/.test(x.apres.slice(0, 16)))), g = un(G.filter((x) => x.dim === "g" || x.dim === "acc"))?.v; let Pu = G.find((x) => x.dim === "W" && x !== Pa && /(utile|mecanique|fourni|useful|output)/.test(x.avant + x.apres))?.v; const et: string[] = [];
  if (!Pu && g) { const r = un(G.filter((x) => x.dim === "kg/m3")), V = G.filter((x) => x.dim === "m3"), m = un(G.filter((x) => x.dim === "kg"))?.v ?? (V.length === 1 && r ? V[0]!.v * r.v : V.length === 1 && /eau|water/.test(t) ? V[0]!.v * 1000 : null), h = un(G.filter((x) => x.dim === "m")), T = G.filter((x) => x.dim === "s" && (V[0] ? x.phrase === V[0].phrase : true)); if (m && h && T.length === 1) { Pu = (m * g * h.v) / T[0]!.v; et.push(`P(${s.t("utile", "useful")}) = m × g × h ÷ t = ${c(m)} × ${c(g)} × ${c(h.v)} ÷ ${c(T[0]!.v)} = ${c(Pu)} W`); } }
  if (!Pu || !Pa || Pu > Pa.v) return null; const v = (100 * Pu) / Pa.v; const sg = /(\d+) ?%/.exec(t); return R("p-rendement", `${c(v)} %${sg && /(garantie|respect)/.test(s.pq) ? s.t(v >= Number(sg[1]) ? " : garantie respectée" : " : garantie non respectée", "") : ""}`, [...et, s.t("rendement = puissance utile ÷ puissance absorbée", "efficiency = useful power ÷ input power"), `${c(Pu)} ÷ ${c(Pa.v)} = ${c(v)} %`]);
};
const pompe: Solveur = (s) => {
  if (!/(puissance)/.test(s.pq) || !/(mecanique|utile|fournie)/.test(s.pq)) return null; const G = grandeurs(s), t = tout(s), g = un(G.filter((x) => x.dim === "g"))?.v, V = un(G.filter((x) => x.dim === "m3")), h = un(G.filter((x) => x.dim === "m")), T = V && un(G.filter((x) => x.dim === "s" && x.phrase === V.phrase)); if (!g || !V || !h || !T || !/eau/.test(t)) return null; const m = V.v * 1000, P = (m * g * h.v) / T.v; return R("p-puissance", `P = ${c(P)} W`, [s.t(`Masse d'eau : ${c(V.v)} m³ × 1 000 kg/m³ = ${c(m, 5)} kg.`, `Mass of water: ${c(m, 5)} kg.`), "P = m × g × h ÷ t", `P = ${c(m, 5)} × ${c(g)} × ${c(h.v)} ÷ ${c(T.v, 5)} = ${c(P)} W`]);
};
/** Dépense mensuelle d'un appareil : P × durée par jour × jours × prix du kWh. */
const depense: Solveur = (s) => {
  const t = tout(s), G = grandeurs(s); if (!/(cout|depense|budget|facture|combien .*(pay|coute)|montant|prix|cost|bill)/.test(s.pq) || !/kwh/.test(t)) return null; const P = G.filter((x) => x.dim === "W"), px = [...t.matchAll(/(\d+(?:[.,]\d+)?) ?(?:f\b|fcfa|frs|francs?)[^.;]{0,24}?kwh|kwh[^.;\d]{0,24}?(\d+(?:[.,]\d+)?) ?(?:f\b|fcfa|frs|francs?)/g)].map((m) => Number((m[1] ?? m[2]!).replace(",", "."))), hj = [...t.matchAll(/(\d+(?:[.,]\d+)?) ?(?:h|heures?|hours?)\b[^.;]{0,14}?(?:par jour|chaque jour|per day|a day|daily|\/ ?jour)/g)].map((m) => Number(m[1]!.replace(",", "."))), j = [...t.matchAll(/(\d+) ?(?:jours|days)/g)].map((m) => Number(m[1])); if (P.length !== 1 || new Set(px).size !== 1 || hj.length !== 1) return null; const J = new Set(j).size === 1 ? j[0]! : /(par mois|mensuel|month)/.test(s.pq) && !j.length ? 30 : null; if (!J) return null; const n = /(\d+) (?:lampes|ampoules|bulbs|lamps|climatiseurs|ventilateurs)/.exec(t), N = n ? Number(n[1]) : 1, E = (N * P[0]!.v * hj[0]! * J) / 1000, v = E * px[0]!;
  return R("e-facture", `${c(v, 5)} F`, [`E = ${N > 1 ? `${N} × ` : ""}${c(P[0]!.v / 1000)} kW × ${c(hj[0]!)} h × ${J} ${s.t("jours", "days")} = ${c(E)} kWh`, `${c(E)} × ${c(px[0]!)} = ${c(v, 5)} F`]);
};
/** Cylindrée d'un moteur. */
const cylindree: Solveur = (s) => {
  const t = tout(s); if (!/(alesage|bore)/.test(t) || !/(course|stroke)/.test(t) || !/(cylindree|capacity|annonce|verifi|calcul|125|cm\^3)/.test(s.pq)) return null; const G = grandeurs(s), a = prendre(G, { dim: "m", mots: /(alesage|bore)/ }), l = prendre(G.filter((x) => x !== a), { dim: "m", mots: /(course|stroke)/ }); if (!a || !l) return null; const n = /(\d+|quatre|deux|trois|six) cylindres/.exec(t), N = /(monocylindre|un seul cylindre|single)/.test(t) ? 1 : n ? ({ deux: 2, trois: 3, quatre: 4, six: 6 } as Record<string, number>)[n[1]!] ?? Number(n[1]) : 1, pi = /3[.,]14/.test(t) ? 3.14 : Math.PI, v = ((pi * a.v * a.v) / 4) * l.v * N * 1e6;
  return R("z-cylindree", `${c(v)} cm³`, [s.t("Cylindrée = π × (alésage ÷ 2)² × course × nombre de cylindres.", "Capacity = π × (bore ÷ 2)² × stroke × number of cylinders."), `V = ${c(pi)} × ${c(a.v * 50)}² × ${c(l.v * 100)}${N > 1 ? ` × ${N}` : ""} = ${c(v)} cm³`]);
};
/** Charge placée sur un plan incliné : force motrice à vitesse constante, réaction. */
const plan: Solveur = (s) => {
  const t = tout(s); if (!/(plan incline|pente|inclined plane|slope|rampe|ramp)/.test(t) || !/(tension|force (motrice|de traction|exercee|necessaire|parallele)|reaction|pull|normal)/.test(s.pq) || /(acceler|enonc|schema)/.test(t)) return null; const G = grandeurs(s), a = un(G.filter((x) => x.dim === "deg")), m = un(G.filter((x) => x.dim === "kg")), g = un(G.filter((x) => x.dim === "g" || x.dim === "acc"))?.v, f = G.find((x) => x.dim === "N" && /(frottement|friction|resist)/.test(x.avant)), P = un(G.filter((x) => x.dim === "N" && x !== f && /(poids|weight)/.test(x.avant)))?.v ?? (m && g ? m.v * g : null); if (!a || !P || (!f && !/(sans frottement|frottements? (sont )?neglig|smooth|frictionless|lisse|negligeables)/.test(t))) return null;
  if (/(reaction|normal)/.test(s.pq) && !/(tension|motrice|traction)/.test(s.pq)) { const v = P * Math.cos(a.v * D2R); return f ? null : R("p-plan-incline", `R = ${c(v)} N`, ["R = P × cos α", `R = ${c(P)} × cos ${c(a.v)}° = ${c(v)} N`]); }
  const v = P * Math.sin(a.v * D2R) + (f?.v ?? 0); return R("p-plan-incline", `F = ${c(v)} N`, [s.t("Le solide est en équilibre ou avance à vitesse constante : les forces se compensent le long de la pente.", "The body is at rest or moves at constant speed: forces balance along the slope."), `F = P × sin α${f ? " + f" : ""}`, `F = ${c(P)} × sin ${c(a.v)}°${f ? ` + ${c(f.v)}` : ""} = ${c(v)} N`]);
};
export const PHYSIQUE_PLUS: readonly Solveur[] = [circuit, melange, niveaux, photo, levier, potence, cinematique, rendement, pompe, depense, cylindree, plan];
void ((s: Sujet) => s);
