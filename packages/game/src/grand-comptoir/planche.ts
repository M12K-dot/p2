/**
 * Une scène, décrite sans la dessiner : une liste de pièces nommées. Chaque mode est une fonction pure, de la
 * vue de la partie vers une planche, et des faits d'une manche vers des temps de récit. La presse (`presse.ts`)
 * pose la planche avec Phaser et glisse chaque pièce de son ancienne place à la nouvelle ; les essais lisent la
 * même planche sans navigateur.
 */
import type { comptoir } from "@p2/pedagogy/client";
import { E, dims, lettres, type Gravure } from "./encre";
import { effigie, buste, type Look, type Mine } from "./gens";
import type { Mot } from "./mots";
import { JETON } from "./objets";

export type ComptoirMode = comptoir.ComptoirMode;
export type SceneSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: ComptoirMode; world: unknown; seats: SceneSeat[]; me: number | null; /** Vrai quand le joueur peut toucher la scène. */ can: boolean;
  pick: unknown; picks: { seat: number; choice: unknown }[]; subjects: Record<string, string>; /** Mots de la scène, dans la langue de l’élève. */ words: Record<Mot, string>;
};
export type Son = "jeton" | "pluie" | "tampon" | "marteau" | "rate" | "papier" | "cloche" | "eau" | "bois" | "verrou" | "chute" | "allume" | "monte" | "touche" | "compte" | "victoire" | "defaite";

type Base = { id: string; x: number; y: number; z: number; a: number };
export type Img = Base & { k: "img"; key: string; w: number; h: number; ox: number; oy: number; r: number };
export type Txt = Base & { k: "txt"; t: string; size: number; c: string; max: number; ox: number; oy: number };
export type Box = Base & { k: "box"; w: number; h: number; c: string };
export type Hot = { k: "hot"; x: number; y: number; w: number; h: number; choice: unknown };
export type Piece = Img | Txt | Box | Hot;
export type Lieu = { x: number; y: number };
/** Un temps du récit. `avec` : le suivant part en même temps. */
export type Temps = { avec?: boolean } & (
  | { b: "vole"; de: Lieu; a: Lieu; cle: string; svg: string; h: number; /** Combien d'exemplaires se suivent. */ n?: number; ms?: number; haut?: number }
  | { b: "dit"; ou: Lieu; t: string; c?: string; fond?: string; taille?: number }
 
  | { b: "bouge"; id: string; vers: Partial<{ x: number; y: number; r: number; a: number; s: number; w: number; h: number }>; ms?: number; ease?: string }
  | { b: "change"; id: string; cle: string; svg: string }
  | { b: "rosace"; ou: Lieu; c: string; r?: number }
  | { b: "voile"; t: string }
  | { b: "secoue"; n: number } | { b: "eclair"; c: string } | { b: "son"; n: Son } | { b: "attend"; ms: number }
);

/** Largeur d'un texte, à peu près : assez pour couper une étiquette. */
export const large = (t: string, size: number) => [...t].reduce((n, c) => n + (/[MWmw]/.test(c) ? 0.86 : /[iIl.,:;'’ ]/.test(c) ? 0.31 : /[A-ZÉÈÀ0-9]/.test(c) ? 0.66 : 0.57), 0) * size;
export const cleLook = (l: Look) => `${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}`;
/** Un nombre avec ses espaces : 1 000 000. */
export const nombre = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");

/** Les gravures déjà faites : une rosace se calcule une fois, pas à chaque toucher. */
const FAITES = new Map<string, string>();
const faite = (cle: string, f: () => string) => { let s = FAITES.get(cle); if (s === undefined) { if (FAITES.size > 600) FAITES.clear(); FAITES.set(cle, (s = f())); } return s; };

export class Planche {
  pieces: Piece[] = []; art = new Map<string, string>(); private noms = new Set<string>(); private faces = new Map<number, (m: Mine) => { id: string; cle: string; svg: string }>();
  constructor(readonly m: SceneModel, readonly W: number, readonly H: number) {}
  get petit() { return this.W < 560; }
  /** Une taille qui suit l'écran : sur téléphone, sur grand écran. */
  t(a: number, b: number) { return this.petit ? a : b; }
  get mots() { return this.m.words; }
  get moi() { return this.m.seats.find((s) => s.me) ?? null; }
  siege(i: number | undefined) { return this.m.seats[i ?? 0] ?? this.m.seats[0]!; }
  matiere(code: string) { return this.m.subjects[code] ?? code; }
  private nomme(id: string) { if (this.noms.has(id)) throw new Error(`pièce en double : ${id}`); this.noms.add(id); return id; }
  a(id: string) { return this.noms.has(id); }
  ou(id: string): Lieu { const x = this.pieces.find((i) => i.k !== "hot" && i.id === id) as Base | undefined; return x ? { x: x.x, y: x.y } : { x: this.W / 2, y: this.H / 2 }; }

  img(id: string, cle: string, art: string | (() => string), x: number, y: number, o: { h?: number; w?: number; ox?: number; oy?: number; r?: number; a?: number; z?: number }) {
    const svg = typeof art === "string" ? art : faite(cle, art), d = dims(svg), h = o.h ?? (o.w! * d.h) / d.w, w = o.w ?? (h * d.w) / d.h; this.art.set(cle, svg);
    this.pieces.push({ k: "img", id: this.nomme(id), key: cle, x, y, w, h, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, r: o.r ?? 0, a: o.a ?? 1, z: o.z ?? 100 });
  }
  /** Le fond, taillé à la mesure de l'écran. */
  fond(nom: string, svg: (W: number, H: number) => string) { const c = `fond:${nom}:${this.W}:${this.H}`; this.img("fond", c, faite(c, () => svg(this.W, this.H)), 0, 0, { w: this.W, ox: 0, oy: 0, z: 0 }); }
  txt(id: string, t: string, x: number, y: number, size: number, o: { c?: string; max?: number; ox?: number; oy?: number; z?: number; a?: number } = {}) { this.pieces.push({ k: "txt", id: this.nomme(id), t, x, y, size, c: o.c ?? E.encre, max: o.max ?? this.W, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, z: o.z ?? 200, a: o.a ?? 1 }); }
  box(id: string, x: number, y: number, w: number, h: number, c: string, o: { a?: number; z?: number } = {}) { this.pieces.push({ k: "box", id: this.nomme(id), x, y, w: Math.max(0.01, w), h: Math.max(0.01, h), c, a: o.a ?? 1, z: o.z ?? 90 }); }
  /** Une zone à toucher, jamais plus petite qu'un doigt. (x, y) : son centre. `serre` : ses voisines la touchent, elle garde sa taille ; le même choix est toujours proposé en grand à côté de la scène. */
  touche(x: number, y: number, w: number, h: number, choice: unknown, serre = false) { const d = serre ? 0 : 44; if (this.m.can) this.pieces.push({ k: "hot", x, y, w: Math.max(d, w), h: Math.max(d, h), choice }); }
  /** Étiquette imprimée. */
  mot(id: string, t: string, x: number, y: number, size: number, o: { fond?: string; c?: string; max?: number; z?: number; ox?: number; a?: number } = {}) {
    const w = Math.min(o.max ?? 999, large(t, size) + size), h = Math.round(size * 1.55), g = x - w * (o.ox ?? 0.5), z = o.z ?? 200;
    this.box(`${id}-f`, g, y - h / 2, w, h, o.fond ?? E.clair, { z, a: o.a }); this.txt(id, t, g + w / 2, y, size, { c: o.c ?? E.encre, max: w - size * 0.5, z: z + 1, a: o.a }); return w;
  }
  /** Mot ou nombre gravé, tenu dans `max` pixels. */
  grave(id: string, t: string, x: number, y: number, h: number, o: Gravure & { max?: number; z?: number; a?: number; ox?: number; r?: number } = {}) {
    const { max, z, a, ox, r, ...q } = o, g = h < 44 ? { ombre: null, ...q } : q, c = `grave:${t}:${JSON.stringify(g)}`, s = faite(c, () => lettres(t, 60, g)), d = dims(s), w = (h * d.w) / 60, k = max && w > max ? max / w : 1;
    this.img(id, c, s, x, y, { h: ((h * d.h) / 60) * k, z: z ?? 220, a, ox, r });
  }
  /** Des jetons et leur nombre. */
  jetons(id: string, n: number, x: number, y: number, h: number, o: { c?: string; filet?: string; z?: number; ox?: number; max?: number } = {}) {
    const t = nombre(n), s = faite(`grave:${t}:${JSON.stringify({ ...(h < 44 ? { ombre: null } : {}), c: o.c, filet: o.filet })}`, () => lettres(t, 60, { c: o.c, filet: o.filet, ombre: h < 44 ? null : undefined })), w = (h * dims(s).w) / 60, all = w + h * 1.25, g = x - all * (o.ox ?? 0.5); this.img(`${id}-j`, "jeton", JETON, g + h * 0.5, y, { h: h * 1.06, z: o.z ?? 220 }); this.grave(id, t, g + h * 1.2, y, h, { c: o.c, filet: o.filet, z: o.z ?? 220, ox: 0, max: o.max }); return all;
  }
  tete(s: SceneSeat, x: number, y: number, h: number, o: { bord?: string; fond?: string; eteint?: boolean; mine?: Mine; id?: string; z?: number; a?: number } = {}) {
    const { id, z, a, ...l } = o, look = { bord: s.me ? E.or : E.encre, ...l }, nom = id ?? `t${s.i}`, vu = (q: typeof look) => { const cle = `effigie:${cleLook(s.look)}:${JSON.stringify(q)}`; return { id: nom, cle, svg: faite(cle, () => effigie(s.look, q)) }; }, v = vu(look);
    if (!id) this.faces.set(s.i, (mine) => vu({ ...look, mine })); this.img(nom, v.cle, v.svg, x, y, { h, z: z ?? 300, a });
  }
  buste(s: SceneSeat, x: number, y: number, h: number, o: { mine?: Mine; id?: string; z?: number; a?: number; r?: number } = {}) { const nom = o.id ?? `t${s.i}`, vu = (mine?: Mine) => { const cle = `buste:${cleLook(s.look)}:${mine ?? ""}`; return { id: nom, cle, svg: faite(cle, () => buste(s.look, { mine })) }; }, v = vu(o.mine); if (!o.id) this.faces.set(s.i, vu); this.img(nom, v.cle, v.svg, x, y, { h, oy: 1, z: o.z ?? 300, a: o.a, r: o.r }); }
  /** Change la mine d'un joueur visible ; rien s'il n'est pas dessiné. */
  mine(i: number | undefined, m: Mine): Temps[] { const v = this.faces.get(i ?? -1)?.(m); return v ? [{ b: "change", ...v }] : []; }
  /** Où se tient un joueur : son portrait, ou le bord de la salle s'il n'est pas dessiné. */
  chez(i: number | undefined): Lieu { return this.a(`t${i}`) ? this.ou(`t${i}`) : { x: this.W * 0.9, y: this.H - 26 }; }
  /** Hauteur de la table des joueurs. */
  get bas() { return Math.round(Math.max(46, Math.min(this.t(62, 92), this.H * 0.2))); }
  nom(s: SceneSeat) { return s.me ? this.mots.toi : s.short; }
  /** La table des joueurs, au bas de la scène : une effigie, un nom, un mot. Rend la hauteur prise. */
  rangee(ligne: (s: SceneSeat) => string, o: { y?: number; h?: number; bas?: string; eteint?: (s: SceneSeat) => boolean; choix?: (s: SceneSeat) => unknown; vise?: number | null } = {}) {
    const all = this.m.seats, moi = this.moi, reste = all.filter((s) => s !== moi), max = Math.max(2, Math.floor(this.W / this.t(56, 78))), vus = [...(moi ? [moi] : []), ...reste].slice(0, max), h = o.h ?? this.bas, y = o.y ?? this.H - h, pas = Math.min(this.W / vus.length, this.t(74, 118)), th = h * 0.66, sz = this.t(10, 13);
    this.box("rang-fond", 0, y, this.W, h + 1, o.bas ?? E.encre, { z: 280 }); this.box("rang-filet", 0, y, this.W, 2, E.or, { z: 281 });
    vus.forEach((s, k) => {
      const x = this.W / 2 + (k - (vus.length - 1) / 2) * pas, vise = o.vise === s.i; if (vise) this.box(`rang-vise${s.i}`, x - pas / 2 + 1, y + 2, pas - 2, h, E.vermillon, { z: 282 });
      this.tete(s, x - pas * 0.5 + th * 0.5 + 2, y + th * 0.5 + 4, th, { eteint: o.eteint?.(s), z: 290 }); const tx = x - pas * 0.5 + th * 0.92 + 4, tw = pas - th * 0.92 - 5;
      this.txt(`rang-n${s.i}`, ligne(s), tx + tw / 2, y + h * 0.36, sz * 1.25, { c: s.me ? E.or : E.clair, max: tw, z: 291 }); this.txt(`rang-q${s.i}`, this.nom(s), x, y + h * 0.87, sz, { c: s.me ? E.or : E.lilas, max: pas - 4, z: 292 });
      const c = o.choix?.(s); if (c !== undefined) this.touche(x, y + h / 2, pas, h, c);
    });
    if (all.length > max) this.txt("rang-plus", `+${all.length - max}`, this.W - 4, y + 8, sz, { c: E.lilas, ox: 1, z: 293 });
    return h;
  }
}
export type Scene = { dessine(p: Planche): void; raconte(p: Planche, ev: SceneEvent[], apres: SceneModel): Temps[] };

/** Les faits qui disent qu'une réponse est ratée. Rien ne part : la scène le montre d'abord, seul, puis le reste. */
export const RATES = new Set(["place-perdue", "caisse-ratee", "petite-ratee", "planche-tremble", "guichet-ferme", "passe-pas", "caisse-fermee", "tache-ratee", "ardoise-floue", "projet-flou", "comptes-faux", "projet-rate", "main-tremble", "lampe-soufflee", "verrou-grippe", "retombe", "marche-ratee", "pile-tombe", "pose-ratee", "encre-seche", "etai-tombe", "facture-due", "rachat-rate", "ordre-refuse"]);
/** Dix ou trente joueurs ne se racontent pas un par un : moi d'abord, puis les premiers. */
export function choisis(p: Planche, ev: SceneEvent[], ks: readonly string[], max = 4): SceneEvent[] { const l = ev.filter((e) => ks.includes(e.k)), moi = l.filter((e) => e.s !== undefined && p.siege(e.s).me), autres = l.filter((e) => !moi.includes(e)); return [...moi, ...autres.slice(0, max)]; }
/** « +24 » chez moi, « Nadia +24 » chez les autres : on voit toujours qui a réussi. */
export const qui = (p: Planche, i: number | undefined, t: string) => (p.siege(i).me ? t : `${p.siege(i).short} ${t}`);
/** Pareil, posé sur le portrait : quand le nom est déjà écrit dessous, le nombre suffit. */
export const ici = (p: Planche, i: number | undefined, t: string) => (p.a(`rang-q${i}`) || p.a(`q${i}`) ? t : qui(p, i, t));
export const dit = (ou: Lieu, t: string, o: { c?: string; fond?: string; taille?: number; avec?: boolean } = {}): Temps => ({ b: "dit", ou, t, c: o.c ?? E.clair, fond: o.fond ?? E.vert, taille: o.taille, avec: o.avec });
export const pluie = (de: Lieu, a: Lieu, n = 3, avec = false): Temps => ({ b: "vole", de, a, cle: "jeton", svg: JETON, h: 22, n, avec });
/**
 * Les réponses ratées. La mienne d'abord, seule, et rien ne part : un mot, une mine défaite, un silence. Puis
 * celles des autres, d'un coup. `mise` : ce que la règle du mode fait perdre de sa propre mise.
 */
export function rates(p: Planche, ev: SceneEvent[], mise: readonly string[] = []): Temps[] {
  const l = ev.filter((e) => RATES.has(e.k) && e.s !== undefined), moi = l.find((e) => p.siege(e.s).me), autres = l.filter((e) => e !== moi).slice(0, 6), out: Temps[] = [];
  const mot = (e: SceneEvent) => (mise.includes(e.k) && e.n ? `${p.mots.rate}, −${nombre(e.n)}` : p.mots.rate);
  if (moi) out.push({ b: "son", n: "rate" }, ...p.mine(moi.s, "peine"), dit(p.chez(moi.s), mot(moi), { fond: E.vermillon, taille: p.t(17, 22) }), { b: "attend", ms: 620 });
  if (autres.length) out.push(...autres.flatMap((e) => [...p.mine(e.s, "peine"), dit(p.chez(e.s), p.mots.rate, { fond: E.violet, taille: p.t(11, 14), avec: true })]), { b: "attend", ms: moi ? 420 : 520 });
  return out;
}
/** Les réussites, l'une après l'autre ; les premières ont leur temps, les suivantes se pressent. */
export function reussites(p: Planche, ev: SceneEvent[], ks: readonly string[], f: (e: SceneEvent, moi: boolean) => Temps[], max = 4): Temps[] { return choisis(p, ev, ks, max).flatMap((e) => { const moi = p.siege(e.s).me; return [...p.mine(e.s, "rire"), ...f(e, moi)]; }); }
