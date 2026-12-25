/**
 * Lit une page nettoyée. Les phrases viennent de la lecture des mots ; les
 * formules sont relues signe par signe, puis remontées d'après leur place :
 * fractions, racines, exposants, indices, vecteurs. Ce qui reste incertain est
 * signalé avec l'endroit de l'image, jamais donné comme sûr.
 */
import { type Boite, type Encre, type Tache, commun, englobe, haut, larg, mediane, mx, my, partie, voisinage } from "./image";
import { malFormee, redresser } from "./forme";
import type { Signes } from "./signes";

export type Mot = Boite & { t: string; c: number; s: (Boite & { t: string; c: number })[] };
export type Ligne = { texte: string; doute: boolean; /** De l'encre près de la ligne n'a pas été lue. */ perdu?: boolean; zone: Boite; /** Confiance du signe le moins sûr. */ sur: number; /** Signes lus et leur place, dans l'ordre. */ suite?: Vu[]; /** Une rangée de tableau, ses cases séparées par « | ». */ rangee?: true };
/** Signe lu à un endroit de l'image. */
export type Vu = Boite & { c: string };
/** Élément d'une ligne : une tache d'encre, ou un bloc déjà lu (fraction, racine). */
type El = Boite & { ta?: Tache; bloc?: string; genre?: "frac" | "racine" | "pile"; p: number; axe?: number; pied?: number; suite?: Vu[] };
type Signe = Boite & { c: string; p: number; niv: -1 | 0 | 1; bloc?: boolean; genre?: "frac" | "racine" | "pile"; suite?: Vu[] };

const FLECHE = "\u20d7";
const COLLES = new Set(["(", "[", "{", "√"]), FERME = new Set([")", "]", "}", ",", ";", ".", ":"]);
const RELATION = new Set(["=", "≠", "≤", "≥", "<", ">", "∈", "∉", "→", "⇒", "⇔", "⊂", "≈", "∘", "∪", "∩"]);
const FONCTION = /(?:cos|sin|tan|ln|log|exp|lim|im|ker|det|pgcd|ppcm)$/i;
const CASSE = new Map([..."cosuvwxz"].flatMap((c) => [[c, c.toUpperCase()], [c.toUpperCase(), c]] as [string, string][]));

/** Signes rares dans une épreuve : il faut une forme nette pour les croire. */
const RARES = new Set([..."∃∀ℕℤ∅ψητ∂∫∪∩⇒⇔ϵ⊥⊂∉ℂ`ˆ´*~ç"]);
/** Mots de deux lettres du français et de l'anglais. */
const COURTS = new Set("le la de du un en et ou où au il on ne se sa si ce ci ma ta tu me te je qu est es as ai ni nu pt cm mm km kg cl dl is of to in at if it or an be by as do no so we he my up us".split(" "));
const TITRE = /^\W*(?:ex[eo]r|partie|part[ _]|probl|situat|quest|activit|[ée]valua|section)/i;
const BAREME = /\d ?(?:pts?|points?)[)\]]?\.?$/, SEUL = /^[([]?\d{1,2}(?:[.,]\d{1,2})? ?pts?[)\]]?\.?$/;
const plat = (b: Boite, X: number) => haut(b) <= Math.max(3, 0.38 * X) && larg(b) >= 2.7 * haut(b);
const quotient = (s: string) => (/^(?:\p{L}'?\([^()]*\)|\p{L}\^\d|√?[\p{L}\d,]+|√\([^()]*\)|\([^()]*\)\^[\p{L}\d])$/u.test(s) ? s : `(${s})`);

export function lecteur(sg: Signes) {
  const idx = new Map(sg.classes.map((c, i) => [c, i]));
  const proba = (e: El, c: string) => (e.ta ? sg.lire(e.ta)[idx.get(c) ?? -1] ?? 0 : 0);
  const tete = (e: El): [string, number] => { if (!e.ta) return ["", 0]; const z = sg.lire(e.ta); let k = 0; for (let i = 1; i < z.length; i++) if (z[i]! > z[k]!) k = i; return [sg.classes[k]!, z[k]!]; };

  /** Chapeau d'un angle : large, le milieu plus haut que les deux bouts. */
  /** Les deux traits d'un = se touchent sur un scan flou : une rangée pleine en haut, une autre en bas, d'un bord à l'autre. */
  const egal = (e: El, X: number) => {
    const t = e.ta, w = larg(e), h = haut(e); if (!t || h < 0.42 * X || h > 0.8 * X || w < 1.25 * h || w > 3 * h || w < 0.55 * X || w > 1.5 * X || proba(e, "∞") > 0.12 || tete(e)[0] === "∞") return false;
    const n = new Float64Array(h), g = new Float64Array(h).fill(Infinity), d = new Float64Array(h); for (let i = 0; i < t.t.length; i += 3) { const y = t.t[i]! - t.y0; n[y]! += t.t[i + 2]! - t.t[i + 1]!; g[y] = Math.min(g[y]!, t.t[i + 1]! - t.x0); d[y] = Math.max(d[y]!, t.t[i + 2]! - t.x0); }
    const plein = (a: number, b: number) => { for (let y = Math.floor(a * h); y < Math.ceil(b * h); y++) if (n[y]! > 0.78 * w && g[y]! < 0.14 * w && d[y]! > 0.86 * w) return true; return false; };
    if (Math.min(...n.subarray(Math.floor(0.3 * h), Math.ceil(0.7 * h))) > 0.85 * Math.max(...n)) return false; // un tiret épais n'a pas de creux
    return plein(0, 0.45) && plein(0.55, 1);
  };
  const chapeau = (e: El, X: number) => {
    const t = e.ta; if (!t || larg(t) < 1.3 * X || haut(t) < 0.22 * X || haut(t) > 0.9 * X) return false;
    const s = [0, 0, 0], n = [0, 0, 0]; for (let i = 0; i < t.t.length; i += 3) for (let x = t.t[i + 1]!; x < t.t[i + 2]!; x++) { const u = (x - t.x0) / larg(t), k = u < 0.2 ? 0 : u > 0.8 ? 2 : u > 0.4 && u < 0.6 ? 1 : -1; if (k >= 0) { s[k]! += t.t[i]!; n[k]!++; } }
    if (!n[0] || !n[1] || !n[2]) return false; const [a, b, c] = s.map((v, k) => v / n[k]!) as [number, number, number], d = 0.3 * haut(t); return a - b > d && c - b > d;
  };
  const corpsDe = (c: string, r: number) => { const l = sg.mesures[c]; return l?.length ? l.map((m) => m[0] - m[1]).reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)) : 0; };
  /** f' dont l'apostrophe touche la lettre : à droite du crochet, l'encre redescend. */
  function primeColle(e: El, X: number): El[] | null {
    const t = e.ta; if (!t || haut(t) < 1.1 * X || haut(t) > 2.2 * X || larg(t) < 0.5 * haut(t) || larg(t) > 0.85 * haut(t) || tete(e)[0] !== "f") return null;
    const w = larg(t), H = haut(t), fond = new Int32Array(w); for (let i = 0; i < t.t.length; i += 3) for (let x = t.t[i + 1]!; x < t.t[i + 2]!; x++) fond[x - t.x0] = Math.max(fond[x - t.x0]!, t.t[i]! + 1 - t.y0);
    let c = -1; for (let x = Math.floor(0.45 * w); x < w - 2; x++) if (c < 0 || fond[x]! <= fond[c]!) c = x;
    const d = Math.max(...fond.slice(c + 1)); if (c < 0 || fond[c]! > 0.2 * H || d < 0.26 * H || d > 0.5 * H || w - c < 0.1 * X) return null;
    return [partie(t, t.x0, t.x0 + c + 1), partie(t, t.x0 + c + 1, t.x1)].map((p) => ({ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, ta: p, p: 0.9 }));
  }

  /** Une tache qui réunit deux signes : on essaie de la couper là où l'encre est la plus mince. */
  function couper(e: El, X: number): El[] {
    const prime = primeColle(e, X); if (prime) return prime;
    const t = e.ta; if (!t || larg(t) < 0.75 * X || haut(t) < 0.6 * X || larg(t) > 6 * X || tete(e)[1] > 0.45 && larg(t) / haut(t) < 1.12 * (sg.formes[tete(e)[0]]?.[1] ?? 9)) return [e];
    const w = larg(t), ink = new Int32Array(w); for (let i = 0; i < t.t.length; i += 3) for (let x = t.t[i + 1]!; x < t.t[i + 2]!; x++) ink[x - t.x0]!++;
    let best: { v: number; g: Tache[] } | null = null;
    for (let x = Math.ceil(0.18 * X); x < w - 0.18 * X; x++) {
      if (ink[x]! > 0.34 * X || ink[x]! > ink[x - 1]! || ink[x]! > (ink[x + 1] ?? 0)) continue;
      const g = [partie(t, t.x0, t.x0 + x), partie(t, t.x0 + x, t.x1)]; if (g.some((p) => p.n < 0.04 * X * X)) continue;
      const [a, b] = g as [Tache, Tache], fleche = haut(a) < 0.6 * X && my(a) < t.y0 + 0.35 * haut(t) && larg(a) > 0.3 * X && haut(b) > 1.3 * X && larg(b) < 0.8 * X; // pointe de flèche collée à une parenthèse
      const v = Math.max(Math.min(...g.map((p) => (plat(p, X) ? 0.8 : tete({ ...p, ta: p, p: 1 })[1]))), fleche ? 0.62 - 0.1 * (larg(b) / X) : 0); if (!best || v > best.v) best = { v, g };
    }
    return best && best.v > Math.max(0.5, tete(e)[1] + 0.15) ? best.g.flatMap((p) => couper({ x0: p.x0, y0: p.y0, x1: p.x1, y1: p.y1, ta: p, p: 0.9 }, X)) : [e];
  }

  /** Suite de signes sur une même ligne → texte. `X` : hauteur des petites lettres autour ; `votes` : lettres vues par la lecture des mots. */
  function rangee(entree: readonly El[], X: number, votes: Mot["s"], base0?: number): { s: string; p: number; suite: Vu[] } {
    let es = entree.flatMap((e) => (e.bloc ? [e] : couper(e, X))).sort((a, b) => a.x0 - b.x0);
    if (!es.length) return { s: "", p: 1, suite: [] };
    const corps = es.filter((e) => !e.bloc && haut(e) > 0.5 * X && !plat(e, X));
    // Taille des caractères et ligne d'écriture, lues sur les signes les plus sûrs.
    const surs = corps.map((e) => ({ e, t: tete(e) })).filter(({ t }) => t[1] > 0.6 && sg.mesures[t[0]]?.length && !"()[]{}/|∫√".includes(t[0]));
    const em0 = X / 0.5, nets = surs.filter(({ t }) => !CASSE.has(t[0])), ems = (nets.length ? nets : base0 !== undefined ? [] : surs.filter(({ t }) => !/[A-Z]/.test(t[0]))).map(({ e, t }) => haut(e) / corpsDe(t[0], haut(e) / em0));
    const em = base0 === undefined && ems.length ? mediane(ems, ems.length > 3 ? 0.65 : 0.8) : Math.min(1.12 * em0, Math.max(0.88 * em0, mediane(ems.filter((x) => x > 0.75 * em0)) || em0));
    const pieds = surs.map(({ e, t }) => { const g = haut(e) / em, m = sg.mesures[t[0]]!.reduce((a, b) => (Math.abs(b[0] - b[1] - g) < Math.abs(a[0] - a[1] - g) ? b : a)); return { y: e.y1 + m[1] * em, g: haut(e) / (m[0] - m[1]) }; }).filter((p) => p.g > 0.82 * em).map((p) => p.y);
    const base = base0 !== undefined ? (() => { const pr = pieds.filter((y) => Math.abs(y - base0) < 0.16 * em); return pr.length ? mediane(pr) : base0; })() : pieds.length ? mediane(pieds) : es.some((e) => e.axe) ? es.find((e) => e.axe)!.axe! + 0.26 * em : Math.max(...es.map((e) => e.y1));

    const out: Signe[] = [], pris = new Set<El>(), vecteurs: Boite[] = [], chapeaux: Boite[] = [], traits: Boite[] = [], coiffes = new Map<El, El>();
    const seul = (b: Boite, c: string, p: number, niv: -1 | 0 | 1 = 0) => out.push({ x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, c, p, niv });
    const niveau = (centre: number, axe = 0.27): -1 | 0 | 1 => { const u = (base - centre) / em - axe; return u > 0.2 ? 1 : u < -0.2 ? -1 : 0; };
    const vote = (e: Boite) => votes.find((v) => Math.abs(mx(v) - mx(e)) < 0.4 * Math.max(larg(e), 0.3 * X) && commun(v.y0, v.y1, e.y0, e.y1) > 0.6 && larg(v) < 1.8 * larg(e) + 4);
    // Flèches et arcs posés au-dessus des lettres.
    for (const e of es) {
      if (e.bloc || larg(e) < 0.4 * X || haut(e) > 0.6 * X) continue;
      const dessous = es.filter((f) => f !== e && !plat(f, X) && haut(f) > 0.45 * X && mx(f) > e.x0 - 0.25 * X && mx(f) < e.x1 + 0.1 * X && f.y0 > e.y0 + 0.1 * haut(e) && f.y0 < e.y1 + 0.45 * X && my(f) > e.y1);
      if (!dessous.length || (base - my(e)) / em < 0.5) continue;
      pris.add(e); if (chapeau(e, X)) { chapeaux.push(e); continue; }
      // mesure algébrique : un trait nu, sans pointe, sur deux points
      if (haut(e) < 0.24 * X && larg(e) > 1.5 * X && proba(e, "→") < 0.2 && dessous.filter((f) => haut(f) > 1.05 * X && /^[A-Zo0%]$/.test(tete(f)[0])).length === 2) { traits.push(e); continue; }
      if (larg(e) < 2.6 * X || proba(e, "→") > 0.3) vecteurs.push(e);
    }
    for (const e of es) {
      if (pris.has(e)) continue; pris.add(e);
      if (e.bloc) { out.push({ x0: e.x0, y0: e.y0, x1: e.x1, y1: e.y1, c: e.bloc, p: e.p, niv: e.genre === "racine" && e.pied !== undefined ? niveau(e.pied - 0.27 * em) : niveau(e.axe ?? my(e)), bloc: true, genre: e.genre, suite: e.suite }); continue; }
      const libres = () => es.filter((f) => !pris.has(f) && !f.bloc);
      if (plat(e, X)) {
        const f = libres().find((f) => plat(f, X) && commun(e.x0, e.x1, f.x0, f.x1) > 0.7 && Math.abs(my(f) - my(e)) < 0.65 * X);
        if (f) { pris.add(f); seul(englobe([e, f]), "=", 0.97, niveau((my(e) + my(f)) / 2)); continue; }
        const g = libres().find((f) => !plat(f, X) && haut(f) > 0.4 * X && commun(e.x0, e.x1, f.x0, f.x1) > 0.7 && f.y1 <= e.y0 + 2 && e.y0 - f.y1 < 0.35 * X && /^[<>+()]$/.test(tete(f)[0]));
        if (g) { pris.add(g); seul(englobe([e, g]), { "<": "≤", "(": "≤", ">": "≥", ")": "≥", "+": "±" }[tete(g)[0]]!, 0.85); continue; }
        const pts = libres().filter((f) => larg(f) < 0.4 * X && haut(f) < 0.4 * X && Math.abs(mx(f) - mx(e)) < 0.25 * X && Math.abs(my(f) - my(e)) < 0.6 * X);
        if (pts.length === 2) { pts.forEach((p) => pris.add(p)); seul(englobe([e, ...pts]), "÷", 0.9); continue; }
        seul(e, "-", 0.95, niveau(my(e), 0.27)); continue;
      }
      if (haut(e) < 0.42 * X && larg(e) > 1.5 * haut(e) && larg(e) < 1.6 * X && e.ta!.n > 0.75 * larg(e) * haut(e)) { seul(e, "-", 0.85, niveau(my(e), 0.27)); continue; }
      const petit = (haut(e) < 0.5 * X && larg(e) < 0.55 * X) || (haut(e) < 0.66 * X && larg(e) < 0.36 * X);
      if (petit) {
        const u = (base - my(e)) / em, haute = haut(e) > 1.35 * larg(e) || (e.y1 - base) / em > 0.075;
        if (larg(e) > 1.7 * haut(e) && u > 0.12) { seul(e, "-", 0.9, niveau(my(e), 0.27)); continue; }
        // deux points, point-virgule, point d'un i ou d'un j
        const f = libres().find((f) => f !== e && Math.abs(mx(f) - mx(e)) < 0.3 * X && f.y0 > e.y1 - 1 && f.y0 - e.y1 < 0.75 * X);
        const g = f ?? libres().find((f) => haut(f) < 0.5 * X && larg(f) < 0.55 * X && Math.abs(mx(f) - mx(e)) < 0.3 * X && e.y0 > f.y1 - 1 && e.y0 - f.y1 < 0.75 * X);
        if (g && haut(g) < 0.55 * X && larg(g) < 0.55 * X) { pris.add(g); const bas = my(g) > my(e) ? g : e; seul(englobe([e, g]), haut(bas) > 1.45 * larg(bas) && haut(bas) > 1.25 * haut(bas === g ? e : g) ? ";" : ":", 0.9); continue; }
        if (f) { coiffes.set(f, e); continue; }
        if (es.some((k) => k !== e && !k.bloc && haut(k) > 0.6 * X && !pris.has(e) === false && mx(e) > k.x0 && mx(e) < k.x1 && e.y0 > k.y1 - 0.15 * X && e.y0 < k.y1 + 0.2 * X && /^[+×=]$/.test(tete(k)[0]))) continue; // miette sous un signe
        if (es.some((k) => k !== e && !k.bloc && pris.has(k) && k.y0 > e.y1 - 2 && k.y0 - e.y1 < 0.45 * X && mx(e) > k.x0 - 0.1 * X && mx(e) < k.x1 + 0.25 * X)) continue; // point ou accent d'une lettre
        // petit moins d'un exposant, 10^(-34) : plus large que haut, avec un chiffre perché juste après
        if (u > 0.42 && larg(e) > 1.2 * haut(e) && larg(e) > 0.25 * X && es.some((k) => k !== e && !k.bloc && haut(k) > 0.55 * X && haut(k) < 1.25 * X && k.y1 < base - 0.3 * X && k.x0 - e.x1 < 0.5 * X && k.x0 > e.x0 && my(e) > k.y0 && my(e) < k.y1)) { seul(e, "-", 0.75, 1); continue; }
        if (u > 0.42) { if (proba(e, "∘") + proba(e, "o") + proba(e, "0") > 0.4 && larg(e) > 0.25 * X) seul(e, "∘", 0.8); else if (haut(e) > 0.22 * X) seul(e, "'", 0.85); continue; }
        if (u > 0.14 && u < 0.42 && !haute) { seul(e, "·", 0.75); continue; }
        seul(e, haute ? "," : ".", 0.85, u < -0.16 ? -1 : 0); continue;
      }
      if (egal(e, X) && (base - my(e)) / em < 0.6) { seul(e, "=", 0.8); continue; }
      // Signe ordinaire : forme, taille et place décident ensemble ; la lecture des mots donne sa voix.
      const z = sg.lire(e.ta!), v = vote(e), h = haut(e) / em, bas = (base - e.y1) / em, forme = larg(e) / haut(e); let points = false;
      const barre = libres().find((f) => plat(f, X) && commun(e.x0, e.x1, f.x0, f.x1) > 0.7 && f.y0 > e.y1 - 0.25 * haut(e) && f.y0 - e.y1 < 0.3 * X);
      if (barre) { const s = ["<", ">", "+", "≤", "≥"].map((c) => [c, z[idx.get(c)!]!] as const).sort((a, b) => b[1] - a[1])[0]!; if (s[1] > 0.35) { pris.add(barre); seul(englobe([e, barre]), { "<": "≤", "≤": "≤", ">": "≥", "≥": "≥", "+": "±" }[s[0]]!, 0.9); continue; } }
      const point = coiffes.get(e) ?? libres().find((f) => haut(f) < 0.45 * X && larg(f) < 0.5 * X && f.y1 <= e.y0 + 2 && e.y0 - f.y1 < 0.5 * X && mx(f) > e.x0 - 0.2 * X && mx(f) < e.x1 + 0.35 * X);
      const sous = vecteurs.find((b) => mx(e) > b.x0 - 0.25 * X && mx(e) < b.x1 + 0.2 * X && b.y0 < e.y0 + 0.1 * X), long = sous && larg(sous) > 1.4 * X;
      const cand: { c: string; niv: -1 | 0 | 1; L: number }[] = [];
      for (let i = 0; i < z.length; i++) {
        const c = sg.classes[i]!, autre = CASSE.get(c); let q = Math.max(z[i]!, autre ? 0.8 * (z[idx.get(autre)!] ?? 0) : 0);
        if (sous && !long && v && v.t.normalize("NFD").length > 1 && z[i]! < 0.05) continue;
        const lu = c === "ı" ? "i" : c === "ȷ" ? "j" : c === "ϵ" ? "∈" : c;
        if (v && (v.t === lu || (v.t === "—" && c === "-") || (!sous && v.t.normalize("NFD")[0] === lu && v.t !== lu))) q += 0.45 * Math.max(0, (v.c - 40) / 60);
        if (c === "√") continue;
        if (sous && !long && !/\p{L}/u.test(c)) continue; // sous une flèche, il n'y a que des lettres
        if (/[≈⇌]/.test(c)) { if (haut(e) < 0.35 * X) continue; q *= 0.08; }
        if (/[→⇔⇒~]/.test(c) && larg(e) < 0.8 * em) q *= 0.02; // un moins un peu épais n'est pas une flèche
        if (/\d/.test(c)) q *= 1.5; else if (RARES.has(c)) q *= 0.25; else if (/[XZKW]/.test(c)) q *= 0.6;
        if (sous && !long) q *= /[ıȷuvwnkab]/.test(c) ? 4 : /[JIy]/.test(c) ? 0.2 : 1; else if (long && /[ıȷl]/.test(c)) q *= 0.02;
        if (q < 0.004) continue;
        const f = sg.formes[c], large = f ? Math.max(0, Math.log(f[0] / forme), Math.log(forme / f[1])) : 0;
        for (const m of sg.mesures[c] ?? []) for (const niv of sous ? ([0] as const) : ([0, 1, -1] as const)) {
          const k = niv ? 0.72 : 1, ph = (m[0] - m[1]) * k, pb = m[1] * k + (niv === 1 ? 0.36 : niv === -1 ? -0.17 : 0), souple = "()[]{}|/∫√".includes(c) ? 4 : 1;
          cand.push({ c, niv, L: Math.log(q) - 0.5 * ((h - ph) / (0.075 * souple)) ** 2 - 0.5 * ((bas - pb) / (0.075 * souple)) ** 2 - (niv ? 0.7 : 0) + (niv === 1 && /\d/.test(c) ? 0.8 : 0) - 0.5 * (Math.max(0, large - (c === "ı" ? 0.25 : 0.08)) / 0.12) ** 2 });
        }
      }
      cand.sort((a, b) => b.L - a.L);
      if (!cand.length) { seul(e, "?", 0); continue; }
      const un = cand[0]!, rival = cand.find((k) => k.c !== un.c && !(k.c === CASSE.get(un.c) && Math.abs(k.L - un.L) > 1.5));
      let c = un.c, p = 1 / (1 + Math.exp((rival?.L ?? -20) - un.L)); if (un.L < -9) p *= 0.4;
      if (c === "ı" || (c === "l" && point && h < 0.62)) { c = "i"; points = true; if (!point && !vecteurs.some((b) => mx(e) > b.x0 - 0.2 * X && mx(e) < b.x1 + 0.2 * X)) { c = un.niv !== 0 ? "I" : un.c === "ı" && z[idx.get("1")!]! > 0.05 ? "1" : "i"; p *= 0.6; } }
      if (c === "ȷ") { c = "j"; points = true; if (!point && !vecteurs.some((b) => mx(e) > b.x0 - 0.3 * X && mx(e) < b.x1 + 0.3 * X)) c = "J"; }
      if (c === "ϵ") c = "∈";
      if (c === "?") { const d = libres().find((f) => haut(f) < 0.45 * X && f.y0 >= e.y1 - 2 && Math.abs(mx(f) - mx(e)) < 0.6 * X); if (d) pris.add(d); }
      if (point) { pris.add(point); if (!points && /[eauoi]/.test(c) && v && v.t.normalize("NFD")[0] === c) c = v.t; }
      seul(e, c, p, un.niv);
    }
    out.sort((a, b) => a.x0 - b.x0);
    for (const b of vecteurs) { const l = out.filter((s) => !s.bloc && /^\p{L}$/u.test(s.c) && mx(s) > b.x0 - 0.25 * X && mx(s) < b.x1 + 0.15 * X); if (l.length) l[l.length - 1]!.c += FLECHE; }
    for (const b of chapeaux) { const l = out.filter((s) => !s.bloc && /^\p{Lu}$/u.test(s.c) && mx(s) > b.x0 - 0.5 * X && mx(s) < b.x1 + 0.5 * X); if (l.length === 3 || l.length === 1) { l[0]!.c = `angle(${l[0]!.c}`; l[l.length - 1]!.c += ")"; } else out.forEach((s) => (s.p = Math.min(s.p, 0.4))); }
    for (const b of traits) { const l = out.filter((s) => mx(s) > b.x0 - 0.3 * X && mx(s) < b.x1 + 0.35 * X); if (!l.length) continue; const z = englobe(l), p = Math.min(...l.map((s) => s.p)); out.push({ ...z, x1: z.x0, c: "barre(", p, niv: 0 }, { ...z, x0: z.x1, c: ")", p, niv: 0 }); out.sort((a, b) => a.x0 - b.x0 || a.x1 - b.x1); }
    const suite = out.flatMap((s) => s.suite ?? [{ x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, c: s.c }]);
    return { ...ecrire(out, em), suite };
  }

  /** Signes placés → écriture en ligne de P2 : x^2, C_f, (a+b)/c, √(3). */
  function ecrire(sgs: Signe[], em: number): { s: string; p: number } {
    // Étages : un signe sans forme propre suit ses voisins ; une parenthèse suit ce qu'elle entoure.
    const pile: Signe[] = [];
    sgs.forEach((s, i) => {
      const a = sgs[i - 1], b = sgs[i + 1], colle = b && b.x0 - s.x1 < 0.45 * em;
      if (s.c === "(") { if (s.niv === 0 && a && b && b.niv !== 0 && colle && haut(s) < 1.02 * em) s.niv = b.niv; else if (s.niv !== 0 && b && b.niv === 0) s.niv = 0; pile.push(s); }
      else if (s.c === ")") { const o = pile.pop(); if (o) s.niv = o.niv; else if (a && a.niv === 0) s.niv = 0; }
      else if (/^[-+,;.·:=]$/.test(s.c)) {
        if (a && b && a.niv === b.niv && a.niv !== 0 && colle) s.niv = a.niv;
        else if (s.niv !== 0 && !(b && b.niv === s.niv && colle) && !(a && a.niv === s.niv && a.x1 > s.x0 - 0.3 * em && !(b && b.niv === 0 && colle))) s.niv = 0;
        else if (s.niv === 0 && s.c === "-" && b && b.niv === 1 && colle && a && s.x0 - a.x1 < 0.2 * em && /[\p{L}\d)]$/u.test(a.c) && b.x0 - s.x1 < 0.2 * em) s.niv = 1;
      }
      if (!a || (a.niv === 0 && (RELATION.has(a.c) || COLLES.has(a.c) || s.x0 - a.x1 > 0.6 * em) && s.c !== "∘")) s.niv = 0;
    });
    for (const s of sgs) {
      const autre = CASSE.get(s.c); if (!autre) continue;
      const v = sgs.filter((k) => k !== s && k.niv === s.niv && !k.bloc && Math.abs(mx(k) - mx(s)) < 4 * em), g = v.filter((k) => /^[ABDEGHLMNRT0-9]$/.test(k.c)).map(haut), b = v.filter((k) => /^[aenmr]$/.test(k.c)).map(haut); if (!g.length && !b.length) continue;
      const G = g.length ? mediane(g) : 1.42 * mediane(b), B = b.length ? mediane(b) : 0.7 * mediane(g), h = haut(s);
      if (h > 0.9 * G) s.c = s.c.toUpperCase(); else if (h < 1.12 * B) s.c = s.c.toLowerCase();
    }
    let s = "", p = 1;
    for (let i = 0; i < sgs.length; ) {
      const g = sgs[i]!; let j = i + 1;
      if (g.niv !== 0) {
        while (j < sgs.length && sgs[j]!.niv === g.niv && sgs[j]!.x0 - sgs[j - 1]!.x1 < 0.5 * em) j++;
        const t = sgs.slice(i, j).map((k) => k.c).join(""); for (const k of sgs.slice(i, j)) p = Math.min(p, k.p);
        if (/^['.,;:·]+$/.test(t)) s += t;
        else if (/^[∘o0O]$/.test(t) && g.niv === 1) s += /[\dNn]$/.test(s) ? "°" : " ∘ ";
        else s += `${g.niv === 1 ? "^" : "_"}${/^(?:[\p{L}\d]|\d+|\(.*\))$/u.test(t) ? t : `(${t})`}`;
        i = j; if (sgs[i] && sgs[i]!.niv === 0 && sgs[i]!.x0 - sgs[i - 1]!.x1 > 0.2 * em && !FERME.has(sgs[i]!.c)) s += " ";
        continue;
      }
      p = Math.min(p, g.p);
      const av = sgs[i - 1], ap = sgs[i + 1], trou = av ? g.x0 - av.x1 : 0, fin = s.slice(-1);
      if (RELATION.has(g.c) || ((g.c === "+" || g.c === "×" || g.c === "-" || g.c === "±" || g.c === "÷") && av && !COLLES.has(av.c) && !/[;,:=≤≥<>≠]$/.test(s.trimEnd()) && trou > 0.08 * em && ap && ap.x0 - g.x1 > 0.08 * em)) s = `${s.trimEnd()}${s ? " " : ""}${g.c} `;
      else if (g.c === "∘" && /[\dN]$/.test(s) && trou < 0.2 * em) s += "°";
      else if (g.bloc) {
        const suit = ap && ap.niv === 0 && /^[\p{L}\d(√]/u.test(ap.c) && ap.x0 - g.x1 < 0.4 * em, colle = trou < 0.25 * em && /[\d)]$/.test(fin);
        if (s && (FONCTION.test(s) || (trou > 0.25 * em && !/[\s([{]$/.test(s)))) s = `${s.trimEnd()} `;
        s += g.genre === "frac" && (suit || (colle && !FONCTION.test(s))) ? `(${g.c})` : g.genre === "racine" && suit && /^√[^(]/.test(g.c) && /^\d/.test(ap!.c) ? `√(${g.c.slice(1)})` : g.c;
      } else s += `${s && fin !== " " && !FERME.has(g.c) && !COLLES.has(fin) && trou > 0.24 * em ? " " : ""}${g.c}`;
      i++;
    }
    return { s: s.replace(/ {2,}/g, " ").replace(/\s+$/, "").replace(/(?<![\p{L}])I(?=n(?: ?[\p{L}(\d]|$))/gu, "l").replace(/(?<=[a-z]\u20d7? ?)[eϵ€](?= ?[A-Zℝℕℤℂ](?![\p{L}]))/gu, (m, i: number, t: string) => (/[{=∈,]/.test(t) || t[i - 1] === FLECHE || t[i - 2] === FLECHE ? "∈" : m)).replace(/\(0(?=[,;] ?i\u20d7)/g, "(O").replace(/(?<=[(,;] ?)[l|](?=[,;)] ?[A-Z)])/g, "I"), p };
  }

  /** Le trait d'une racine touche parfois la parenthèse qui la suit, √2) : on les sépare. */
  function decoller(e: El, X: number): El[] {
    const t = e.ta; if (!t || larg(t) < 1.3 * X || larg(t) > 12 * X || haut(t) < 1.1 * X || haut(t) > 4 * X) return [e];
    const w = larg(t), H = haut(t), bas = new Int32Array(w); for (let i = 0; i < t.t.length; i += 3) if (t.t[i]! > t.y0 + 0.3 * H) for (let x = t.t[i + 1]!; x < t.t[i + 2]!; x++) bas[x - t.x0]!++;
    // sous le trait, rien, puis une parenthèse au bout
    let x = w - 1; while (x > 0 && w - x < 0.75 * X && bas[x]!) x--; if (bas[x] || w - x < 0.12 * X) return [e];
    let vide = 0; for (let k = x; k > 0 && !bas[k]; k--) vide++; if (vide < 0.35 * X) return [e];
    for (let c = x + 1; c > x - 0.3 * X; c--) {
      const g = [partie(t, t.x0, t.x0 + c), partie(t, t.x0 + c, t.x1)] as const; if (haut(g[1]) < 0.75 * H) continue;
      const [s, p] = tete({ ...g[1], ta: g[1], p: 1 }); if (s === ")" && p > 0.35) return g.map((k) => ({ x0: k.x0, y0: k.y0, x1: k.x1, y1: k.y1, ta: k, p: 1 }));
    }
    return [e];
  }

  /** Racines et fractions, des plus petites aux plus grandes : chacune devient un bloc lu. */
  function blocs(e: Encre, votes: Mot["s"]): El[] {
    const X = e.X; let els: El[] = e.taches.flatMap((t) => decoller({ x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1, ta: t, p: 1 }, X));
    const pres = voisinage(els, 3 * X), barres = new Set(els.filter((b) => plat(b, X) && larg(b) > 0.55 * X && larg(b) < 40 * X && b.ta!.n < 0.3 * X * larg(b)));
    for (const b of [...barres]) if (pres(b, 0, 0.62 * X).some((c) => c !== b && plat(c, X) && commun(b.x0, b.x1, c.x0, c.x1) > 0.8 && Math.min(larg(b), larg(c)) > 0.75 * Math.max(larg(b), larg(c)) && larg(b) < 1.8 * X)) barres.delete(b);
    const racines = new Set(els.filter((r) => { const t = r.ta!; if (larg(t) < 0.7 * X || haut(t) < 0.8 * X || haut(t) > 5 * X) return false;
      const [c, sur] = tete(r); if (c !== "√" && sur > 0.55 && larg(t) < 1.5 * X) return false;
      // une racine n'a, à droite, que son trait du haut
      const x = t.x0 + 0.62 * larg(t); let bas = 0, hautd = 0; for (let i = 0; i < t.t.length; i += 3) { const k = Math.max(0, t.t[i + 2]! - Math.max(x, t.t[i + 1]!)); if (t.t[i]! > t.y0 + 0.3 * haut(t)) bas += k; else hautd += k; }
      return hautd > 0.3 * larg(t) && bas < 0.06 * hautd && pres(r, 0).some((c) => c !== r && haut(c) > 0.42 * X && larg(c) < 0.85 * larg(r) && dedans(c, r, X)); }));
    for (const s of [...barres, ...racines].sort((a, b) => larg(a) - larg(b))) {
      if (!els.includes(s)) continue;
      if (racines.has(s)) {
        let c = els.filter((k) => k !== s && dedans(k, s, X)).sort((a, b) => a.x0 - b.x0);
        // une parenthèse qui se ferme sans s'être ouverte est après la racine
        if (c.length > 1 && tete(c[c.length - 1]!)[0] === ")" && !c.slice(0, -1).some((k) => k.bloc?.includes("(") || tete(k)[0] === "(")) c = c.slice(0, -1);
        if (!c.length) continue;
        const r = rangee(c, sousX(c, X), votes); const z = englobe([s, ...c]);
        els = els.filter((k) => k !== s && !c.includes(k)); els.push({ ...z, bloc: /^[\p{L}\d,]+$/u.test(r.s) ? `√${r.s}` : `√(${r.s})`, genre: "racine", p: r.p, suite: [{ x0: s.x0, y0: s.y0, x1: s.x1, y1: s.y1, c: "√" }, ...r.suite], axe: (s.y0 + s.y1) / 2, pied: mediane(c.filter((k) => k.bloc || haut(k) > 0.4 * X).map((k) => k.pied ?? k.y1)) }); continue;
      }
      const large = els.filter((k) => k !== s && mx(k) > s.x0 - 0.12 * X && mx(k) < s.x1 + 0.12 * X && k.x0 > s.x0 - 0.5 * X && k.x1 < s.x1 + 0.6 * X && !(haut(k) < 0.4 * X && larg(k) < 0.4 * X && mx(k) > s.x1 - 0.05 * X) && my(k) > s.y0 - 3.4 * X && my(k) < s.y1 + 3.4 * X);
      const cote = (up: boolean) => {
        const l = large.filter((k) => (up ? k.y1 <= s.y0 + 2 : k.y0 >= s.y1 - 2)).sort((a, b) => (up ? b.y1 - a.y1 : a.y0 - b.y0)), g: El[] = []; let bord = up ? s.y0 : s.y1;
        const grand = l.find((k) => haut(k) > 0.4 * X); if (!grand || (up ? s.y0 - grand.y1 : grand.y0 - s.y1) > 1.35 * X) return g;
        for (const k of l) { if ((up ? bord - k.y1 : k.y0 - bord) > (g.length ? 0.2 : 1.35) * X) continue; g.push(k); bord = up ? Math.min(bord, k.y0) : Math.max(bord, k.y1); if (Math.abs(bord - my(s)) > 4.4 * X) return []; }
        return g;
      };
      const a = cote(true), b = cote(false); if (!a.length || !b.length || !a.some((k) => haut(k) > 0.4 * X) || !b.some((k) => haut(k) > 0.4 * X)) continue;
      const za = englobe(a), zb = englobe(b), ok = (z: Boite) => Math.abs(mx(z) - mx(s)) < 0.12 * larg(s) + 0.3 * X;
      // le texte qui continue de part et d'autre : c'est un soulignement, pas une fraction
      const bord = (z: Boite) => els.some((k) => !a.includes(k) && !b.includes(k) && k !== s && !plat(k, X) && haut(k) > 0.8 * X && haut(k) < 1.9 * X && !/^[()[\]{}|]$/.test(tete(k)[0]) && commun(k.y0, k.y1, z.y0, z.y1) > 0.6 && (Math.abs(k.x1 - z.x0) < 0.3 * X || Math.abs(k.x0 - z.x1) < 0.3 * X));
      if (!ok(za) || !ok(zb) || bord(za) || bord(zb)) continue;
      // S O' : l'apostrophe dépasse du trait
      for (const [g, z] of [[a, za], [b, zb]] as const) if (!/^\d$/.test(tete(g.filter((k) => haut(k) > 0.4 * X).sort((p, q) => q.x1 - p.x1)[0] ?? g[0]!)[0])) g.push(...els.filter((k) => !g.includes(k) && k.ta && haut(k) < 0.8 * X && haut(k) > 1.2 * larg(k) && k.x0 >= z.x1 - 0.1 * X && k.x0 - z.x1 < 0.45 * X && my(k) < z.y0 + 0.4 * haut(z) && my(k) > z.y0 - 0.4 * X));
      const x = sousX([...a, ...b], X), n = rangee(a, x, votes), d = rangee(b, x, votes);
      if (TITRE.test(serrer(n.s))) continue; // « Exercice 1 » souligné, avec du texte dessous
      els = els.filter((k) => k !== s && !a.includes(k) && !b.includes(k));
      els.push({ ...englobe([s, ...a, ...b]), bloc: `${quotient(serrer(n.s))}/${quotient(serrer(d.s))}`, genre: "frac", p: Math.min(n.p, d.p), axe: my(s), suite: [...n.suite, ...d.suite] });
    }
    return piles(els, X, votes);
  }

  /** Matrices et systèmes : ce qu'une grande parenthèse ou une accolade tient sur plusieurs rangées. */
  function piles(els: El[], X: number, votes: Mot["s"]): El[] {
    const grands = els.filter((g) => g.ta && haut(g) > 2.3 * X && haut(g) < 14 * X && larg(g) < 0.42 * haut(g) && larg(g) < 1.5 * X && larg(g) > 0.12 * X).sort((a, b) => a.x0 - b.x0);
    /** Éléments rangés par hauteur : une rangée finit quand la suivante ne la recouvre plus. */
    const rangees = (c: readonly El[]) => {
      const gros = c.filter((k) => k.bloc || haut(k) > 0.55 * X).sort((a, b) => my(a) - my(b)), r: El[][] = [];
      for (const k of gros) { const l = r[r.length - 1], z = l && englobe(l); if (z && commun(z.y0, z.y1, k.y0, k.y1) > 0.45) l.push(k); else r.push([k]); }
      for (const k of c) if (!gros.includes(k)) { const l = r.map((l) => ({ l, d: Math.abs(my(englobe(l)) - my(k)) })).sort((a, b) => a.d - b.d)[0]; if (l) l.l.push(k); }
      return r.map((l) => l.sort((a, b) => a.x0 - b.x0));
    };
    const lire = (l: El[]) => { const r = rangee(l, X, votes); return { s: serrer(r.s), p: r.p, suite: r.suite }; };
    for (const g of grands) {
      if (!els.includes(g)) continue; const [c] = tete(g), ouvre = (t: Tache) => { let a = 0, b = 0, n = 0, m = 0; for (let i = 0; i < t.t.length; i += 3) { const v = (t.t[i]! - t.y0) / haut(t), x = (t.t[i + 1]! + t.t[i + 2]!) / 2; if (v < 0.12 || v > 0.88) { a += x; n++; } else if (v > 0.42 && v < 0.58) { b += x; m++; } } return n && m ? a / n - b / m : 0; };
      const sens = ouvre(g.ta!), dans = (k: El) => my(k) > g.y0 && my(k) < g.y1 && k.x0 > g.x0 + 0.3 * larg(g);
      const d = sens > 0.08 * X || c === "[" ? grands.find((d) => d !== g && els.includes(d) && d.x0 > g.x1 + 0.5 * X && d.x0 - g.x1 < 22 * X && Math.abs(d.y0 - g.y0) < 0.25 * haut(g) && Math.abs(d.y1 - g.y1) < 0.25 * haut(g) && (ouvre(d.ta!) < -0.08 * X || tete(d)[0] === "]")) : undefined;
      if (d) {
        const l = els.filter((k) => k !== g && k !== d && dans(k) && mx(k) < d.x1 && (k.bloc || larg(k) > 0.09 * X)), r = rangees(l); if (r.length < 2 || r.length > 4 || l.some((k) => haut(k) > 0.8 * haut(g))) continue;
        const cases = r.map((l) => { const o: El[][] = []; let fin = -Infinity; for (const k of l) { if (k.x0 - fin > 0.85 * X) o.push([]); o[o.length - 1]!.push(k); fin = Math.max(fin, k.x1); } return o; });
        if (cases.some((c) => c.length !== cases[0]!.length)) continue;
        // (C_f) : un indice est plus bas que sa lettre, mais à sa droite ; les rangées d'une matrice sont l'une sous l'autre
        if (cases.some((c, i) => i > 0 && (my(englobe(r[i]!)) - my(englobe(r[i - 1]!)) < 1.15 * X || c.some((k, j) => { const u = englobe(k), v = englobe(cases[0]![j]!); return commun(u.x0, u.x1, v.x0, v.x1) < 0.25 && Math.abs(mx(u) - mx(v)) > 0.6 * X; })))) continue;
        const lus = cases.map((r) => r.map(lire)), tous = lus.flat();
        els = els.filter((k) => k !== g && k !== d && !l.includes(k)); els.push({ ...englobe([g, d]), bloc: `(${lus.map((r) => r.map((x) => x.s).join(" ")).join(" ; ")})`, genre: "pile", p: Math.min(...tous.map((x) => x.p)), axe: my(g), suite: tous.flatMap((x) => x.suite) });
        continue;
      }
      // accolade d'un système : les rangées vont jusqu'au premier grand blanc
      if (!(c === "{" || (haut(g) > 3 * X && sens > 0 && /^[([|{/lf∫]$/.test(c)))) continue;
      const suite: El[] = []; let fin = g.x1; for (const k of els.filter((k) => k !== g && dans(k)).sort((a, b) => a.x0 - b.x0)) { if (k.x0 - fin > 2.2 * X) break; suite.push(k); fin = Math.max(fin, k.x1); }
      const r = rangees(suite).map((l) => { while (l.length > 3 && !l[l.length - 1]!.bloc && haut(l[l.length - 1]!) < 0.6 * X && !plat(l[l.length - 1]!, X) && l[l.length - 1]!.x0 - Math.max(...l.slice(0, -1).map((k) => k.x1)) > 0.45 * X) l.pop(); return l; }); if (r.length < 2 || r.length > 4 || suite.some((k) => haut(k) > 0.8 * haut(g)) || r.some((l) => l.length < 3) || r.filter((l) => l.some((k) => (k.ta && /^[=≈]$/.test(tete(k)[0])) || (plat(k, X) && l.some((j) => j !== k && plat(j, X) && commun(j.x0, j.x1, k.x0, k.x1) > 0.7)))).length < 2) continue;
      const lus = r.map((l) => rangee(l, X, votes)); els = els.filter((k) => k !== g && !suite.includes(k));
      els.push({ ...englobe([g, ...suite]), bloc: `{ ${lus.map((x) => x.s).join(" ; ")} }`, genre: "pile", p: Math.min(...lus.map((x) => x.p)), axe: my(g), suite: lus.flatMap((x) => x.suite) });
    }
    return els;
  }
  const dedans = (c: Boite, r: Boite, X: number) => mx(c) > r.x0 + 0.25 * X && c.x0 > r.x0 && mx(c) < r.x1 + 0.1 * X && c.x1 < r.x1 + 0.35 * X && c.y0 > r.y0 - 0.1 * X && my(c) < r.y1 && c.y1 < r.y1 + 0.3 * X;
  /** Petites lettres d'une fraction ou d'une racine : leur taille se lit sur elles. */
  const sousX = (g: readonly El[], X: number) => { const l = g.filter((e) => e.ta && !plat(e, X) && haut(e) > 0.4 * X).map((e) => { const [c, p] = tete(e), m = sg.mesures[c]; return p > 0.5 && m?.length && !"()[]{}√".includes(c) && !(CASSE.has(c) && /[a-z]/.test(c) === false) ? (0.5 * haut(e)) / corpsDe(c, 0.6) : 0; }).filter(Boolean); return l.length ? mediane(l, 0.6) : 0.8 * X; };
  const serrer = (s: string) => s.replace(/ ([-+=×]) /g, "$1");

  /** `a`, petit, est nettement plus haut que sa voisine : un exposant, pas la lettre d'à côté. */
  const perche = (a: Boite, b: Boite, X: number) => haut(a) < 1.15 * X && a.y1 < b.y1 - 0.4 * X && a.y0 < b.y0 - 0.2 * X;
  /** `a`, petit, pend sous la ligne de sa voisine : un indice. */
  const pendu = (a: Boite, b: Boite, X: number) => haut(a) < 1.3 * X && haut(b) > 0.9 * X && a.y1 > b.y1 + 0.18 * X && a.y0 > b.y0 + 0.3 * X;
  const decale = (a: Boite, b: Boite, X: number) => perche(a, b, X) || pendu(a, b, X);
  function lignes(e: Encre, mots: readonly Mot[]): Ligne[] {
    if (!e.tableaux.length) return lignesDe(e, mots);
    // chaque case d'un tableau se lit seule, puis la rangée se recompose : a | b | c
    const dans = (b: Boite, c: Boite) => mx(b) > c.x0 && mx(b) < c.x1 && my(b) > c.y0 && my(b) < c.y1, zones = e.tableaux.map((t) => englobe(t.flat())), rangees: Ligne[] = [];
    for (const t of e.tableaux) for (const r of t) {
      const lues = r.map((c) => lignesDe({ ...e, taches: e.taches.filter((k) => dans(k, c)), figures: [], tableaux: [] }, mots.filter((m) => dans(m, c)), true)), l = lues.flat(); if (!l.length) continue;
      rangees.push({ texte: r.length > 1 ? lues.map((x) => x.map((y) => y.texte).join(" ").replace(/ {2,}/g, " ")).join(" | ") : l.map((y) => y.texte).join(" "), doute: l.some((x) => x.doute), zone: englobe(r), sur: Math.min(...l.map((x) => x.sur)), suite: l.flatMap((x) => x.suite ?? []), rangee: true });
    }
    const hors = (b: Boite) => !zones.some((z) => dans(b, z)), reste = lignesDe({ ...e, taches: e.taches.filter(hors), figures: e.figures, tableaux: [] }, mots.filter(hors));
    return [...reste, ...rangees].sort((a, b) => my(a.zone) - my(b.zone) || a.zone.x0 - b.zone.x0);
  }
  function lignesDe(e: Encre, mots: readonly Mot[], caseSeule = false): Ligne[] {
    const X = e.X, votes = mots.flatMap((m) => m.s), els = blocs(e, votes);
    const coeur = (k: El): Boite => (k.axe && k.genre !== "racine" ? { x0: k.x0, x1: k.x1, y0: k.axe - 0.55 * X, y1: k.axe + 0.55 * X } : k.pied ? { x0: k.x0, x1: k.x1, y0: k.pied - 1.4 * X, y1: k.pied } : k);
    const gros = els.filter((k) => k.bloc || (haut(k) > 0.62 * X && larg(k) > 0.1 * X)).map((k) => ({ ...coeur(k), k }));
    // Morceaux de ligne : lettres voisines qui se recouvrent en hauteur.
    const pere = new Map(gros.map((g) => [g, g])), rac = (g: (typeof gros)[number]): (typeof gros)[number] => { let r = g; while (pere.get(r) !== r) r = pere.get(r)!; pere.set(g, r); return r; }, pres = voisinage(gros, 3 * X);
    for (const g of gros) for (const v of pres(g, 1.7 * X, 0)) if (v !== g && !decale(g, v, X) && !decale(v, g, X) && commun(g.y0, g.y1, v.y0, v.y1) > 0.55 && rac(g) !== rac(v)) pere.set(rac(g), rac(v));
    const groupes = new Map<object, typeof gros>(); for (const g of gros) { const r = rac(g); groupes.set(r, [...(groupes.get(r) ?? []), g]); }
    const morceaux = [...groupes.values()].map((l) => ({ l, z: englobe(l), ...ecriture(l.length < 4 && l.some(({ k }) => k.axe && k.genre !== "racine") ? l.filter(({ k }) => k.axe && k.genre !== "racine") : l, X) })); // (3/2)² : l'exposant ne dit pas où est la ligne
    type Rang = { y: (x: number) => number; ms: typeof morceaux };
    const rangs: Rang[] = [];
    // Un exposant ou un indice collé à une lettre la suit, même si d'autres signes sont à sa hauteur plus loin.
    const suit = new Map<object, (typeof morceaux)[number]>();
    for (const m of morceaux) {
      if (m.l.length > 6 || m.l.some((g) => haut(g) > 1.32 * X)) continue;
      const v = morceaux.filter((o) => o !== m && suit.get(o) !== m).flatMap((o) => o.l.map((g) => ({ o, g, d: m.z.x0 - g.x1 }))).filter(({ g, d }) => d > -0.4 * X && d < 0.5 * X && haut(g) > 0.9 * X && haut(g) < 2.4 * X && commun(g.y0, g.y1, m.z.y0, m.z.y1) > 0.1 && decale(m.z, g, X)).sort((a, b) => a.d - b.d)[0];
      if (v && (v.o.l.length > 1 || haut(v.g) > 1.2 * X)) suit.set(m, v.o);
    }
    for (const m of [...morceaux].filter((m) => !suit.has(m)).sort((a, b) => b.l.length - a.l.length)) {
      const r = rangs.map((r) => ({ r, d: Math.min(...r.ms.map((k) => { const x = mx(m.z) > mx(k.z) ? (m.z.x0 + k.z.x1) / 2 : (m.z.x1 + k.z.x0) / 2; return Math.abs(k.y(x) - m.y(x)); })) })).filter(({ r, d }) => d < 0.5 * X && !r.ms.some((k) => commun(k.z.x0, k.z.x1, m.z.x0, m.z.x1) > 0.3)).sort((a, b) => a.d - b.d)[0]?.r;
      if (r) r.ms.push(m); else rangs.push({ y: m.y, ms: [m] });
    }
    for (const m of suit.keys()) { let o = m as (typeof morceaux)[number]; for (let k = 0; k < 9 && suit.has(o); k++) o = suit.get(o)!; const r = rangs.find((r) => r.ms.includes(o)); if (r) r.ms.push(m as (typeof morceaux)[number]); else rangs.push({ y: (m as (typeof morceaux)[number]).y, ms: [m as (typeof morceaux)[number]] }); }
    const de = new Map<El, Rang>(); for (const r of rangs) for (const m of r.ms) for (const g of m.l) de.set(g.k, r);
    // Un petit morceau seul, collé à une ligne : exposant, indice, ou signe décalé.
    for (const r of [...rangs]) {
      const n = r.ms.reduce((s, m) => s + m.l.length, 0); if (n > 8 || r.ms.some((m) => m.l.some((g) => haut(g) > 1.25 * X))) continue; const z = englobe(r.ms.map((m) => m.z));
      const h = rangs.filter((q) => q !== r && q.ms.reduce((s, m) => s + m.l.length, 0) > n && Math.abs(q.y(mx(z)) - r.y(mx(z))) < 3.2 * X).flatMap((q) => q.ms.flatMap((m) => m.l.filter((g) => Math.abs(q.y(mx(z)) - r.y(mx(z))) < (haut(g) > 1.9 * X && larg(g) < X && z.y1 < my(g) ? 3.2 : 1.45) * X && (z.x0 - g.x1 < 0.5 * X || (z.x0 - g.x1 < 1.4 * X && els.some((p) => haut(p) < 0.4 * X && larg(p) > 0.25 * X && p.x0 > g.x1 - 0.3 * X && p.x1 < z.x0 + 0.3 * X && my(p) > z.y0 && my(p) < z.y1))) && z.x0 - g.x1 > -0.6 * X && commun(g.y0, g.y1, z.y0, z.y1) > (haut(z) < 1.25 * X && z.x0 > mx(g) ? -0.2 : 0.12)).map((g) => ({ q, d: Math.abs(z.x0 - g.x1) })))).sort((a, b) => a.d - b.d)[0];
      if (h && haut(z) < 1.5 * X) { for (const m of r.ms) { h.q.ms.push(m); for (const g of m.l) de.set(g.k, h.q); } rangs.splice(rangs.indexOf(r), 1); }
    }
    const autour = voisinage(gros, 3 * X);
    for (const k of els) if (!de.has(k)) {
      const v = autour(k, 2.4 * X, 1.2 * X).map((g) => ({ g, d: Math.max(0, g.y0 - k.y1, k.y0 - g.y1) + 0.35 * Math.max(0, g.x0 - k.x1, k.x0 - g.x1) + (k.y0 > g.y1 ? 0.35 * X : 0) })).sort((a, b) => a.d - b.d)[0];
      if (v) de.set(k, de.get(v.g.k)!);
    }
    const contenu = new Map<Rang, El[]>(); for (const [k, r] of de) contenu.set(r, [...(contenu.get(r) ?? []), k]);
    const out: (Ligne & { base: number; y: Rang["y"] })[] = [], perdus: El[] = [];
    for (const r of rangs) {
      const l = (contenu.get(r) ?? []).sort((a, b) => a.x0 - b.x0), zone = englobe(l); if (!l.length) continue;
      const t = ligne(l, r.y, X, mots, votes, e.figures, caseSeule); if (t && t.texte.trim()) out.push({ ...t, zone, base: r.y(mx(zone)), y: r.y }); else perdus.push(...l);
    }
    // de l'encre laissée de côté contre une ligne : il manque peut-être un signe
    for (const k of perdus) if (haut(k) > 0.45 * X && larg(k) > 0.25 * X && haut(k) < 2.2 * X) { const o = out.find((o) => k.x0 > o.zone.x0 - 0.8 * X && k.x1 < o.zone.x1 + 0.8 * X && Math.max(o.zone.y0 - k.y1, k.y0 - o.zone.y1) < 0.35 * X && o.texte.length > 6); if (o) o.perdu = true; }
    // page qui ondule : un barème de la marge droite, un peu plus haut que sa question, la rejoint
    for (const b of [...out]) {
      if (!SEUL.test(b.texte)) continue;
      const q = out.filter((o) => o !== b && o.zone.x1 < b.zone.x0 + 0.5 * X && o.texte.length > 6 && !BAREME.test(o.texte)).map((o) => ({ o, d: Math.min(Math.abs(o.base - b.base), Math.abs(o.y(mx(b.zone)) - b.base)) })).sort((u, v) => u.d - v.d)[0];
      if (!q || q.d > 1.3 * X) continue; const o = q.o;
      o.texte += `    ${b.texte}`; o.zone = englobe([o.zone, b.zone]); o.doute ||= b.doute; o.sur = Math.min(o.sur, b.sur); o.suite = [...(o.suite ?? []), ...(b.suite ?? [])]; out.splice(out.indexOf(b), 1);
    }
    return out.sort((a, b) => a.base - b.base || a.zone.x0 - b.zone.x0).map(({ base: _b, y: _y, ...x }) => x);
  }

  /** Ligne sur laquelle les lettres sont posées ; elle peut pencher sur une photo. */
  function ecriture(l: readonly Boite[], X: number): { y: (x: number) => number } {
    const m = mediane(l.map((g) => g.y1), 0.45); let a = 0, b = m;
    const pts = l.map((g) => ({ x: mx(g), y: g.y1 }));
    if (pts.length > 9 && Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x)) > 10 * X) for (const tol of [0.6, 0.22, 0.14]) {
      const s = pts.filter((p) => Math.abs(p.y - a * p.x - b) < tol * X); if (s.length < 8) break;
      const mX = s.reduce((t, p) => t + p.x, 0) / s.length, mY = s.reduce((t, p) => t + p.y, 0) / s.length, v = s.reduce((t, p) => t + (p.x - mX) ** 2, 0);
      a = s.reduce((t, p) => t + (p.x - mX) * (p.y - mY), 0) / v; if (Math.abs(a) > 0.05) { a = 0; b = m; break; } b = mY - a * mX;
    }
    return { y: (x) => a * x + b };
  }

  /** La lecture des mots étire parfois la première ou la dernière lettre par-dessus le mot voisin. */
  function ajuster(m: Mot, ici: readonly Mot[]): Mot {
    const dans = ici.filter((o) => o !== m && commun(o.y0, o.y1, m.y0, m.y1) > 0.5 && o.x0 > m.x0 && mx(o) < m.x1 && larg(o) < larg(m)); if (!dans.length || m.s.length < 2) return m;
    const der = m.s[m.s.length - 1]!, pre = m.s[0]!, droite = dans.filter((o) => mx(o) > der.x0), gauche = dans.filter((o) => mx(o) < pre.x1);
    return { ...m, x0: Math.max(m.x0, ...gauche.map((o) => o.x1)), x1: Math.min(m.x1, ...droite.map((o) => o.x0)) };
  }

  /** Exposant ou indice : petit signe net, nettement au-dessus ou au-dessous de la ligne d'écriture. */
  const etage = (k: El, base: number, X: number) => {
    if (k.bloc || haut(k) > 1.25 * X || larg(k) > 1.3 * X) return false; const haute = k.y1 < base - 0.42 * X, basse = k.y1 > base + 0.08 * X && k.y0 > base - 0.75 * X && k.y0 < base - 0.1 * X;
    if (plat(k, X)) return k.y1 < base - 0.75 * X && larg(k) > 0.3 * X;
    return (haute || basse) && haut(k) > 0.55 * X && larg(k) > 0.2 * X && /^[\dA-Za-z+()\u0131]$/.test(tete(k)[0]);
  };
  const NOMBRE = /^[([]?\d+(?:[.,]\d+)?(?:%|pts?|h|cm|m|kg|g)?[)\]]?[.,;:]?$/, REPERE = /^(?:[IVX]{1,4}|\d{1,2}|[a-h])(?:[.\-]\d{1,2})*[.)\-:]*$/;
  const PHRASE = /^[«"“(]?(?:[ldnscjmtLDNSCJMT]|qu|Qu|lorsqu|jusqu|puisqu|aujourd)?['’]?\p{L}{2,}(?:[-'’]\p{L}+)*(?:\((?:e|s|es)\)s?)?-?[»"”)]?[.,;:?!…]*$/u;
  const SIGLE = /^(?:[A-Z]{2,4}|im\p{L}|[a-z]{2})$/u;
  function ligne(l: El[], ecrit: (x: number) => number, X: number, mots: readonly Mot[], votes: Mot["s"], figures: readonly Boite[], caseSeule = false): Ligne | null {
    const z = englobe(l), ici = mots.filter((m) => m.y0 < z.y1 && m.y1 > z.y0 && m.x1 > z.x0 - X && m.x0 < z.x1 + X), libre = new Set(l);
    const pieces: { x0: number; x1: number; s: string; p: number; phrase: boolean; suite?: Vu[] }[] = [], vus = (m: Mot): Vu[] => m.s.map(({ t, x0, y0, x1, y1 }) => ({ x0, y0, x1, y1, c: t }));
    for (const m of ici.map((m) => ajuster(m, ici)).sort((a, b) => a.x0 - b.x0)) {
      const s = l.filter((k) => libre.has(k) && mx(k) > m.x0 - 0.1 * X && mx(k) < m.x1 + 0.1 * X && my(k) > m.y0 - 0.35 * X && my(k) < m.y1 + 0.3 * X); if (!s.length || s.some((k) => k.bloc) || commun(m.y0, m.y1, z.y0, z.y1) < 0.5) continue;
      const lettres = m.t.replace(/[^\p{L}]/gu, ""), signesVus = s.filter((k) => haut(k) > 0.6 * X).length, chiffres = m.t.replace(/[^\d]/g, "").length;
      // une flèche ou un trait au-dessus : c'est une formule
      if (s.some((k) => larg(k) > 0.55 * X && haut(k) < 0.6 * X && my(k) < m.y0 + 0.25 * X && k.y1 < ecrit(mx(k)) - 0.9 * X && (proba(k, "ˆ") < 0.4 || chapeau(k, X)))) continue;
      // un petit bout collé à une seule parenthèse est plus souvent une formule qu'un mot
      const bout = lettres.length < 4 && !/^\(?(?:pts?|cm|mm|km|kg|ans|min|mol|mks?)\)?[.,;:]?$/.test(m.t) && /[([{]/.test(m.t) !== /[)\]}]/.test(m.t);
      const mot = !bout && !(lettres.length < 4 && /[;:]$/.test(m.t) && lettres === lettres.toUpperCase() && lettres.length > 1) && PHRASE.test(m.t) && m.t !== "In" && !(lettres.length < 4 && lettres === lettres.toUpperCase() && (/["”?’']/.test(m.t) || m.c < 82)) && signesVus >= 0.45 * lettres.length && signesVus <= 1.7 * lettres.length + 1 && (lettres.length === 2 ? (COURTS.has(lettres.toLowerCase()) || lettres === lettres.toUpperCase()) && m.c > 55 : lettres.length === 3 ? m.c > 62 : m.c > (lettres.length < 5 ? 55 : 30));
      const nombre = NOMBRE.test(m.t) && m.c > 80 && Math.abs(signesVus - chiffres - lettres.length - (m.t.match(/[()[\]]/g)?.length ?? 0) - (m.t.includes("%") ? 1 : 0)) <= (m.t.includes("%") ? 2 : 0);
      // une virgule ou un point d'encre que la lecture des mots n'a pas vus : 91,26 n'est pas 9126
      const points = nombre ? s.filter((k) => haut(k) < 0.6 * X && larg(k) < 0.5 * X && haut(k) > 0.12 * X && my(k) > ecrit(mx(k)) - 0.3 * X).length : 0;
      // les deux lectures ne voient pas le même chiffre : on relit signe par signe
      if (nombre) { const g = s.filter((k) => haut(k) > 0.6 * X).sort((a, b) => a.x0 - b.x0), c = m.t.replace(/[.,;:]/g, ""); if (g.length === c.length && g.some((k, i) => { const [t, p] = tete(k); return /\d/.test(c[i]!) && /\d/.test(t) && t !== c[i] && p > 0.6; })) continue; }
      if (nombre && points > (m.t.match(/[.,;:]/g)?.length ?? 0)) continue;
      const repere = !pieces.length && REPERE.test(m.t) && m.c > 55 && m.x0 < z.x0 + 0.5 * X, seul = /^(?:à|[AayY]-t-\p{L}+[.?]?|%|n°|N°)$/u.test(m.t) && m.c > 45;
      if (!mot && !nombre && !repere && !seul) continue;
      // deux signes qui ne sont pas à la même hauteur, S_0 lu « se », ou plus de signes que de lettres, pK_a lu « pK »
      if (mot && lettres.length < 3) { const g = s.filter((k) => haut(k) > 0.6 * X && !plat(k, X)).sort((a, b) => a.x0 - b.x0), pied = g.map((k) => (/^[gjpqyQ,;]$/.test(tete(k)[0]) ? ecrit(mx(k)) : k.y1)); if ((g.length > lettres.length && !COURTS.has(lettres.toLowerCase())) || Math.max(...pied) - Math.min(...pied) > 0.28 * X) continue; }
      // un petit signe perché ou pendu juste après, cm², pK_a : c'est une formule
      const pose = mediane(s.filter((k) => haut(k) > 0.6 * X).map((k) => k.y1)), net = (k: El) => haut(k) < 1.02 * X && k.y1 < pose - 0.4 * X && etage(k, ecrit(mx(k)), X);
      const dernier = s.filter((k) => haut(k) > 0.6 * X && !net(k)).sort((a, b) => b.x1 - a.x1)[0];
      if (dernier && lettres.length < 5 && l.some((k) => k !== dernier && libre.has(k) && k.x0 > dernier.x1 - 0.2 * X && k.x0 - dernier.x1 < 0.4 * X && (s.includes(k) ? net(k) || (plat(k, X) && etage(k, ecrit(mx(k)), X) && !/[-–—]/.test(m.t)) : etage(k, ecrit(mx(k)), X)))) continue;
      // « de f » lu d'un seul tenant : une lettre écartée du mot est une variable
      const gr = s.filter((k) => haut(k) > 0.6 * X).sort((a, b) => a.x0 - b.x0), trous = gr.slice(1).map((k, i) => k.x0 - gr[i]!.x1), tm = mediane(trous);
      if (mot && !/['’-]/.test(m.t) && gr.length > 2 && gr.length === lettres.length) { const t0 = trous[0]!, t1 = trous[trous.length - 1]!; if (t1 > 0.34 * X && t1 > tm + 0.22 * X || t0 > 0.34 * X && t0 > tm + 0.22 * X) {
        const der = t1 >= t0, iso = der ? gr[gr.length - 1]! : gr[0]!, reste = s.filter((k) => (der ? mx(k) < iso.x0 : mx(k) > iso.x1)), t = der ? m.t.replace(/\p{L}[^\p{L}]*$/u, "") : m.t.replace(/^[^\p{L}]*\p{L}/u, "");
        if (COURTS.has(t.toLowerCase()) || t.length > 3) { reste.forEach((k) => libre.delete(k)); const b = englobe(reste); pieces.push({ x0: b.x0, x1: b.x1, s: t, p: 1, phrase: true, suite: vus(m) }); continue; }
      } }
      s.forEach((k) => libre.delete(k)); const b = englobe(s); pieces.push({ x0: b.x0, x1: b.x1, s: m.t, p: m.c > 60 ? 1 : 0.4 + m.c / 200, phrase: true, suite: vus(m) });
    }
    // Le reste, entre deux mots : des formules.
    const bornes = pieces.map((p) => mx({ ...p, y0: 0, y1: 0 })).sort((a, b) => a - b), rang = (k: El) => bornes.filter((b) => b < mx(k)).length, groupes = new Map<string, El[]>();
    let suite = 0, fin = -Infinity, cle = -1;
    for (const k of l.filter((k) => libre.has(k))) { const r = rang(k); if (r !== cle || k.x0 - fin > 2.6 * X) suite++; cle = r; fin = Math.max(k.x0 - fin > 2.6 * X || r !== cle ? k.x1 : fin, k.x1); const c = `${suite}`; groupes.set(c, [...(groupes.get(c) ?? []), k]); }
    for (const g of groupes.values()) { const r = rangee(g, X, votes, ecrit(mx(englobe(g)))), b = englobe(g); if (r.s) pieces.push({ x0: b.x0, x1: b.x1, s: r.s, p: r.p, phrase: false, suite: r.suite }); }
    pieces.sort((a, b) => a.x0 - b.x0);
    // miettes à droite de la ligne, ou petit bout sans mot ni nombre : reste d'un dessin
    while (pieces.length > 1) { const d = pieces[pieces.length - 1]!, a = pieces[pieces.length - 2]!; if (!d.phrase && d.x0 - a.x1 > 4 * X && ((d.s.length < 8 && !/[\p{L}]|^\d/u.test(d.s)) || (d.s.length < 12 && malFormee(d.s)))) pieces.pop(); else break; }
    if (!caseSeule && !pieces.some((p) => p.phrase) && pieces.map((p) => p.s).join("").length < 10 && !pieces.some((p) => /[=≤≥<>\d]/.test(p.s))) return null;
    // majuscule vue au milieu d'une phrase : la lecture des mots confond parfois « Une » et « une »
    pieces.forEach((p, i) => { if (i > 1 && p.phrase && /^(?:Le|La|Les|Un|Une|Des|De|Du|Et|Est|En|Au|Ou|Où|On|Se)$/.test(p.s) && /[\p{L}\d\u20d7],?$/u.test(pieces[i - 1]!.s)) p.s = p.s.toLowerCase(); });
    // lettres d'une figure, ou miettes sans aucun mot
    if (!pieces.some((p) => p.phrase && /\p{L}{3}/u.test(p.s)) && figures.some((f) => z.x0 < f.x1 + 1.5 * X && z.x1 > f.x0 - 1.5 * X && z.y0 < f.y1 + 1.8 * X && z.y1 > f.y0 - 1.5 * X) && (pieces.every((p) => p.s.length < 4) || pieces.some((p) => p.p < 0.5))) return null;
    if (!caseSeule && l.length < 4 && !l.some((k) => k.genre === "pile") && pieces.every((p) => p.p < 0.6)) return null;
    let texte = ""; pieces.forEach((p, i) => { const a = pieces[i - 1], t = a ? p.x0 - a.x1 : 0; texte += `${!a ? "" : t > 4 * X ? "    " : (t > 0.2 * X || (a.phrase && p.phrase)) && !/^[.,)\]]/.test(p.s) && !/[([]$/.test(a.s) ? " " : ""}${p.s}`; });
    const moins = caseSeule && /^-\s?\d/.test(texte); // -15,2 seul dans sa case n'est pas une puce
    texte = redresser(texte); if (moins && !texte.startsWith("-")) texte = `-${texte}`;
    return { texte, doute: pieces.some((p) => p.p < 0.62) || malFormee(texte), zone: z, sur: Math.min(...pieces.map((p) => p.p)), suite: pieces.flatMap((p) => p.suite ?? []) };
  }
  return { lignes };
}
