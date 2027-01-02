/**
 * Une scène, décrite sans la dessiner : une liste de pièces nommées, posées sur une trame. Chaque mode est une
 * fonction pure, de la vue de la partie vers une trame, et des faits d'une manche vers des temps de récit. Le
 * métier (`metier.ts`) la tisse avec Phaser ; les essais la lisent sans navigateur.
 */
import type { cartes } from "@p2/pedagogy/client";
import type { Jeu, Rep } from "./geste";
import { portrait, type Look, type Mine } from "./gens";
import { coupe, exposants, largeur } from "./mesure";
import type { Mot } from "./mots";
import type { CarteMode } from "./objets";
import { P, FIL, type Bande, type EtatCarte, type Grille, carteDos, carteFace, dims, motPerle, rang, svg, tapis } from "./perles";

export type { CarteMode } from "./objets";
export type SceneSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
/** Le défi affiché : ce qu'il montre, ce que l'élève a déjà touché, et la correction quand elle est arrivée. */
export type DefiScene = { vue: cartes.DefiView; rep: Rep; /** Hauteur des cartes du plateau qu'on vient de regarder. */ case?: number; fin?: { justes: boolean[]; correction: string[] } | null };
export type SceneModel = {
  mode: CarteMode; world: unknown; seats: SceneSeat[]; me: number | null; /** Vrai quand le joueur peut toucher la scène. */ can: boolean;
  pick: unknown; picks: { seat: number; choice: unknown }[]; subjects: Record<string, string>; /** Mots de la scène, dans la langue de l’élève. */ words: Record<Mot, string>; defi: DefiScene | null;
};
export type Geste = { carte: number } | { tete: number } | { passe: boolean };
export type Son = "carte" | "pose" | "juste" | "rate" | "vole" | "perles" | "tambour" | "lampe" | "fil" | "marche" | "coup" | "couronne" | "retourne" | "gong" | "touche" | "compte" | "victoire" | "defaite";

type Base = { id: string; x: number; y: number; z: number; a: number };
export type Img = Base & { k: "img"; key: string; w: number; h: number; ox: number; oy: number; r: number; /** Se retourne quand son image change. */ tourne?: boolean };
/** Un texte déjà coupé en lignes : chacune tient dans `max`. */
export type Txt = Base & { k: "txt"; t: string; size: number; c: string; max: number; ox: number; oy: number; /** Lié à une carte : il la suit. */ de?: string };
export type Box = Base & { k: "box"; w: number; h: number; c: string };
export type Hot = { k: "hot"; x: number; y: number; w: number; h: number; choice?: unknown; geste?: Geste };
export type Piece = Img | Txt | Box | Hot;
export type Lieu = { x: number; y: number };
/** Un temps du récit. `avec` : le suivant part en même temps. */
export type Temps = { avec?: boolean } & (
  | { b: "vole"; de: Lieu; a: Lieu; cle: string; svg: string; h: number; n?: number; ms?: number; haut?: number; tour?: number }
  | { b: "dit"; ou: Lieu; t: string; c?: string; fond?: string; taille?: number }
  | { b: "bouge"; id: string; vers: Partial<{ x: number; y: number; r: number; a: number; s: number; w: number; h: number }>; ms?: number; ease?: string }
  | { b: "change"; id: string; cle: string; svg: string; tourne?: boolean }
  | { b: "eclat"; ou: Lieu; c: readonly string[]; n?: number; r?: number }
  | { b: "onde"; ou: Lieu; c: string; r?: number }
  | { b: "bandeau"; t: string; c?: string }
  | { b: "secoue"; n: number } | { b: "son"; n: Son } | { b: "attend"; ms: number }
);
export const cleLook = (l: Look) => `${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}`;
const FAITES = new Map<string, string>();
export const faite = (cle: string, f: () => string) => { let s = FAITES.get(cle); if (s === undefined) { if (FAITES.size > 700) FAITES.clear(); FAITES.set(cle, (s = f())); } return s; };
/** Une perle seule, pour les voler par poignées. */
export const perle = (c: string): { cle: string; svg: string } => ({ cle: `perle:${c}`, svg: faite(`perle:${c}`, () => svg(14, 14, rang([{ x: 0, y: 0, c }], 13))) });
export const TAILLE_MIN = 13;

export class Trame {
  pieces: Piece[] = []; art = new Map<string, string>(); private noms = new Set<string>(); private faces = new Map<number, (m: Mine) => { id: string; cle: string; svg: string }>(); haut = 0; bas = 0;
  constructor(readonly m: SceneModel, readonly W: number, readonly H: number) {}
  get petit() { return this.W < 560; }
  t(a: number, b: number) { return this.petit ? a : b; }
  get mots() { return this.m.words; }
  get moi() { return this.m.seats.find((s) => s.me) ?? null; }
  siege(i: number | undefined) { return this.m.seats[i ?? 0] ?? this.m.seats[0]!; }
  matiere(code: string) { return this.m.subjects[code] ?? code; }
  nom(s: SceneSeat) { return s.me ? this.mots.toi : s.short; }
  private nomme(id: string) { if (this.noms.has(id)) throw new Error(`pièce en double : ${id}`); this.noms.add(id); return id; }
  a(id: string) { return this.noms.has(id); }
  ou(id: string): Lieu { const x = this.pieces.find((i) => i.k !== "hot" && i.id === id) as Img | undefined; return x ? { x: x.x + (x.ox === 0 && x.w ? x.w / 2 : 0), y: x.y + (x.oy === 0 && x.h ? x.h / 2 : 0) } : { x: this.W / 2, y: this.H / 2 }; }

  img(id: string, cle: string, art: string | (() => string), x: number, y: number, o: { h?: number; w?: number; ox?: number; oy?: number; r?: number; a?: number; z?: number; tourne?: boolean }) {
    const s = typeof art === "string" ? art : faite(cle, art), d = dims(s), h = o.h ?? (o.w! * d.h) / d.w, w = o.w ?? (h * d.w) / d.h; this.art.set(cle, s);
    this.pieces.push({ k: "img", id: this.nomme(id), key: cle, x, y, w, h, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, r: o.r ?? 0, a: o.a ?? 1, z: o.z ?? 100, tourne: o.tourne });
  }
  /** Un objet de perles, tenu par sa hauteur. */
  obj(id: string, cle: string, g: () => Grille, x: number, y: number, h: number, o: { oy?: number; ox?: number; z?: number; a?: number; r?: number } = {}) { this.img(id, `obj:${cle}`, () => g().svg(6), x, y, { h, ...o }); }
  /** Le tapis, et ses deux bandes : la scène se joue entre elles. */
  fond(haut: Bande, bas: Bande, o: { sol?: string; seme?: string } = {}) { const c = this.t(4, 6); this.haut = 6 * c; this.bas = 6 * c; const k = `tapis:${haut}:${bas}:${this.W}:${this.H}:${o.sol ?? ""}${o.seme ?? ""}`; this.img("fond", k, () => tapis(this.W, this.H, haut, bas, { c, ...o }), 0, 0, { w: this.W, ox: 0, oy: 0, z: 0 }); }
  box(id: string, x: number, y: number, w: number, h: number, c: string, o: { a?: number; z?: number } = {}) { this.pieces.push({ k: "box", id: this.nomme(id), x, y, w: Math.max(0.01, w), h: Math.max(0.01, h), c, a: o.a ?? 1, z: o.z ?? 90 }); }
  /** Un texte entier : il se coupe en lignes, puis rapetisse, mais ne perd jamais une lettre. */
  txt(id: string, t: string, x: number, y: number, size: number, o: { c?: string; max?: number; lignes?: number; ox?: number; oy?: number; z?: number; a?: number; de?: string; min?: number } = {}) {
    const max = o.max ?? this.W, n = o.lignes ?? 1, min = o.min ?? 9; let s = size, l = coupe(t, s, max); while (s > min && (l.length > n || l.some((q) => largeur(q, s) > max))) { s -= 0.5; l = coupe(t, s, max); }
    this.pieces.push({ k: "txt", id: this.nomme(id), t: l.join("\n"), x, y, size: s, c: o.c ?? P.noir, max, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, z: o.z ?? 200, a: o.a ?? 1, de: o.de }); return { size: s, lignes: l.length };
  }
  /** Une étiquette : des mots clairs sur une plaque sombre. */
  mot(id: string, t: string, x: number, y: number, size: number, o: { fond?: string; c?: string; max?: number; z?: number; ox?: number; a?: number; lignes?: number } = {}) {
    const max = Math.min(o.max ?? this.W - 8, this.W - 8), n = o.lignes ?? 1; let s = size, l = coupe(t, s, max - s); while (s > 9 && (l.length > n || l.some((q) => largeur(q, s) > max - s))) { s -= 0.5; l = coupe(t, s, max - s); }
    const w = Math.max(...l.map((q) => largeur(q, s))) + s, h = Math.round(s * (0.45 + 1.2 * l.length)), g = Math.max(4, Math.min(this.W - w - 4, x - w * (o.ox ?? 0.5))), z = o.z ?? 210; this.box(`${id}-f`, g, y - h / 2, w, h, o.fond ?? P.noir, { z, a: o.a });
    this.pieces.push({ k: "txt", id: this.nomme(id), t: l.join("\n"), x: g + w / 2, y, size: s, c: o.c ?? P.ivoire, max: w, ox: 0.5, oy: 0.5, z: z + 1, a: o.a ?? 1 }); return { w, h };
  }
  /** Un mot ou un nombre en perles. */
  perles(id: string, t: string, x: number, y: number, h: number, o: { c?: string | readonly string[]; max?: number; z?: number; ox?: number; a?: number } = {}) { const c = o.c ?? "k", k = `mot:${t}:${typeof c === "string" ? c : c.join("")}`, s = faite(k, () => motPerle(t, c).svg(6)), d = dims(s), w = (h * d.w) / d.h, r = o.max && w > o.max ? o.max / w : 1; this.img(id, k, s, x, y, { h: h * r, z: o.z ?? 220, ox: o.ox, a: o.a }); }
  /** Une zone à toucher, jamais plus petite qu'un doigt. (x, y) : son centre. */
  touche(x: number, y: number, w: number, h: number, choice: unknown, serre = false) { const d = serre ? 0 : 44; if (this.m.can) this.pieces.push({ k: "hot", x, y, w: Math.max(d, w), h: Math.max(d, h), choice }); }
  geste(x: number, y: number, w: number, h: number, geste: Geste) { this.pieces.push({ k: "hot", x, y, w, h, geste }); }

  /** Une carte à l'endroit, son texte entier dedans. (x, y) : son coin. */
  carte(id: string, x: number, y: number, w: number, h: number, o: { t?: string; lignes?: string[]; taille?: number; etat?: EtatCarte; dos?: number; z?: number; r?: number; a?: string; gauche?: number } = {}) {
    const z = o.z ?? 120, e = o.etat ?? "libre", W = Math.round(w), H = Math.round(h), dos = o.dos !== undefined && o.t === undefined && !o.lignes, cle = dos ? `dos:${o.dos}:${W}:${H}:${e}` : `face:${W}:${H}:${e}:${o.a ?? ""}`;
    this.img(id, cle, () => (dos ? carteDos(W, H, o.dos, { etat: e === "mienne" ? "libre" : e }) : carteFace(W, H, e, { c: Math.min(6, H / 7), a: o.a })), x + w / 2 + 1.5, y + h / 2 + 2, { h: H + 4, z, r: o.r, tourne: true });
    if (!dos) { const g = o.gauche ?? 0; if (o.lignes) this.pieces.push({ k: "txt", id: this.nomme(`${id}-t`), t: o.lignes.join("\n"), x: x + g + (w - g) / 2, y: y + h / 2, size: o.taille ?? 15, c: e === "eteinte" ? "#5d554e" : P.noir, max: w - g - 10, ox: 0.5, oy: 0.5, z: z + 1, a: 1, de: id }); else if (o.t !== undefined) this.txt(`${id}-t`, o.t, x + g + (w - g) / 2, y + h / 2, o.taille ?? 15, { max: w - g - 14, lignes: 6, z: z + 1, de: id, c: e === "eteinte" ? "#5d554e" : P.noir }); }
  }
  tete(s: SceneSeat, x: number, y: number, h: number, o: { bord?: string; fond?: string; eteint?: boolean; mine?: Mine; id?: string; z?: number; a?: number } = {}) {
    const { id, z, a, ...l } = o, look = { bord: s.me ? "j" : "k", ...l }, nom = id ?? `t${s.i}`, vu = (q: typeof look) => { const cle = `tete:${cleLook(s.look)}:${JSON.stringify(q)}`; return { id: nom, cle, svg: faite(cle, () => portrait(s.look, q)) }; }, v = vu(look);
    if (!id) this.faces.set(s.i, (mine) => vu({ ...look, mine })); this.img(nom, v.cle, v.svg, x, y, { h, z: z ?? 300, a });
  }
  mine(i: number | undefined, m: Mine): Temps[] { const v = this.faces.get(i ?? -1)?.(m); return v ? [{ b: "change", ...v }] : []; }
  /** Où se tient un joueur : son portrait, ou le bord de la salle s'il n'est pas dessiné. */
  chez(i: number | undefined): Lieu { return this.a(`t${i}`) ? this.ou(`t${i}`) : { x: this.W - 30, y: this.H - this.bas - 22 }; }
  get hauteurRang() { return this.t(58, 84); }
  /** La rangée des joueurs, au-dessus de la bande du bas : moi d'abord, puis les autres. Rend l'ordonnée où elle commence. */
  rangee(ligne: (s: SceneSeat) => string, o: { eteint?: (s: SceneSeat) => boolean; choix?: (s: SceneSeat) => unknown; vise?: number | null; fond?: (s: SceneSeat) => string; parmi?: SceneSeat[] } = {}): number {
    const all = o.parmi ?? this.m.seats, moi = all.find((s) => s.me), reste = all.filter((s) => s !== moi), h = this.hauteurRang, y = this.H - this.bas - h, sz = this.t(11.5, 14), place = Math.max(this.t(62, 92), Math.ceil(Math.max(...all.map((s) => largeur(ligne(s), sz))) + h * 0.68 + 9)), max = Math.max(2, Math.floor((this.W - 8) / place)), vus = [...(moi ? [moi] : []), ...reste].slice(0, max), pas = Math.min((this.W - 8) / vus.length, this.t(84, 128)), th = h * 0.68;
    this.box("rang-fond", 0, y, this.W, h, P.noir, { z: 280 });
    vus.forEach((s, k) => {
      const x = this.W / 2 + (k - (vus.length - 1) / 2) * pas; if (o.vise === s.i) this.box(`rang-vise${s.i}`, x - pas / 2 + 1, y + 1, pas - 2, h - 2, P.cobalt, { z: 282 });
      this.tete(s, x - pas * 0.5 + th * 0.5 + 3, y + th * 0.5 + 3, th, { eteint: o.eteint?.(s), fond: o.fond?.(s), z: 290 }); const tw = pas - th - 7;
      this.txt(`rang-n${s.i}`, ligne(s), x - pas * 0.5 + th + 5 + tw / 2, y + th * 0.52, sz * 1.3, { c: s.me ? P.jaune : P.ivoire, max: tw, z: 291 }); this.txt(`rang-q${s.i}`, this.nom(s), x, y + h - sz * 0.75, sz, { c: s.me ? P.jaune : P.sable, max: pas - 4, z: 292 });
      const c = o.choix?.(s); if (c !== undefined) this.touche(x, y + h / 2, pas, h, c);
    });
    if (all.length > max) this.txt("rang-plus", `+${all.length - max}`, this.W - 5, y + 9, sz, { c: P.sable, ox: 1, z: 293 }); return y;
  }
}
export type Scene = { /** Motif des deux bandes, et dos des cartes : chaque mode a les siens. */ haut: Bande; bas: Bande; dos: number; /** Hauteur voulue, quand le contenu l'impose. */ hauteur?(m: SceneModel, W: number): number; dessine(p: Trame): void; raconte(p: Trame, ev: SceneEvent[], apres: SceneModel): Temps[] };
export const defiVisible = (m: SceneModel): m is SceneModel & { defi: DefiScene } => m.defi !== null;
export type { Jeu, Rep, Bande };
export { P, FIL, exposants, largeur, coupe };

/** Dix ou trente joueurs ne se racontent pas un par un : moi d'abord, puis les premiers. */
export function choisis(p: Trame, ev: SceneEvent[], ks: readonly string[], max = 4): SceneEvent[] { const l = ev.filter((e) => ks.includes(e.k)), moi = l.filter((e) => e.s !== undefined && p.siege(e.s).me), autres = l.filter((e) => !moi.includes(e)); return [...moi, ...autres.slice(0, max)]; }
/** « +4 » sur un portrait dont le nom est écrit dessous ; « Nadia +4 » ailleurs. */
export const qui = (p: Trame, i: number | undefined, t: string) => (p.siege(i).me || p.a(`rang-q${i}`) ? t : `${p.siege(i).short} ${t}`);
export const dit = (ou: Lieu, t: string, o: { c?: string; fond?: string; taille?: number; avec?: boolean } = {}): Temps => ({ b: "dit", ou, t, c: o.c ?? P.ivoire, fond: o.fond ?? P.lagon, taille: o.taille, avec: o.avec });
export const poignee = (de: Lieu, a: Lieu, c: string = P.jaune, n = 4, avec = false): Temps => ({ b: "vole", de, a, ...perle(c), h: 12, n, avec });
/**
 * Les réponses ratées. La mienne d'abord, seule, et rien ne part : un mot, une mine défaite, un silence. Puis
 * celles des autres, d'un coup, plus petites.
 */
export function rates(p: Trame, ev: SceneEvent[]): Temps[] {
  const l = ev.filter((e) => e.k === "rate" && e.s !== undefined), moi = l.find((e) => p.siege(e.s).me), autres = l.filter((e) => e !== moi).slice(0, 6), out: Temps[] = [];
  if (moi) out.push({ b: "son", n: "rate" }, ...p.mine(moi.s, "peine"), dit(p.chez(moi.s), p.mots.rate, { fond: P.brique, taille: p.t(17, 22) }), { b: "attend", ms: 620 });
  if (autres.length) out.push(...autres.flatMap((e) => [...p.mine(e.s, "peine"), dit(p.chez(e.s), p.mots.rate, { fond: "#5d554e", taille: p.t(12, 14), avec: true })]), { b: "attend", ms: moi ? 380 : 480 });
  return out;
}
/** Les réussites, l'une après l'autre ; les premières ont leur temps, les suivantes se pressent. */
export function reussites(p: Trame, ev: SceneEvent[], ks: readonly string[], f: (e: SceneEvent, moi: boolean) => Temps[], max = 4): Temps[] { return choisis(p, ev, ks, max).flatMap((e) => { const moi = p.siege(e.s).me; return [...p.mine(e.s, "rire"), ...f(e, moi)]; }); }
