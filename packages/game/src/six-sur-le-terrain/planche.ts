/**
 * Une scène, décrite sans la dessiner : des pièces nommées, posées sur une feuille. Chaque mode est une fonction
 * pure, de la vue de la partie vers une planche, et des faits d'un échange vers des temps de récit. L'atelier
 * (`atelier.ts`) tire la planche avec Phaser ; les essais lisent la même sans navigateur.
 */
import type { six } from "@p2/pedagogy/client";
import { E, dims, lettres, type Lettrage } from "./encre";
import { joueur, portrait, type Camp, type Look, type Mine, type Pose, type Tenue } from "./gens";
import type { Mot } from "./mots";
import { BALLON, ETOILE } from "./objets";

export type SixMode = six.SixMode;
export type SceneSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: SixMode; world: unknown; seats: SceneSeat[]; me: number | null; /** Vrai quand le joueur peut toucher la scène. */ can: boolean;
  pick: unknown; picks: { seat: number; choice: unknown }[]; subjects: Record<string, string>; /** Mots de la scène, dans la langue de l'élève. */ words: Record<Mot, string>;
};
export type Son = "frappe" | "passe" | "rebond" | "filet" | "sifflet" | "rate" | "semelle" | "contre" | "ace" | "vague" | "carte" | "foule" | "plonge" | "tourne" | "touche" | "compte" | "victoire" | "defaite";

type Base = { id: string; x: number; y: number; z: number; a: number };
export type Img = Base & { k: "img"; key: string; w: number; h: number; ox: number; oy: number; r: number; /** Passage d'encre : la pièce assombrit ce qu'elle couvre. */ encre: boolean };
export type Txt = Base & { k: "txt"; t: string; size: number; c: string; max: number; ox: number; oy: number };
export type Box = Base & { k: "box"; w: number; h: number; c: string };
export type Hot = { k: "hot"; x: number; y: number; w: number; h: number; choice: unknown };
export type Piece = Img | Txt | Box | Hot;
export type Lieu = { x: number; y: number };
/** Un temps du récit. `avec` : le suivant part en même temps. */
export type Temps = { avec?: boolean } & (
  | { b: "vole"; de: Lieu; a: Lieu; cle: string; svg: string; h: number; ms?: number; /** Hauteur de l'arc. */ haut?: number; /** Traînée de points derrière le ballon. */ file?: string }
  | { b: "dit"; ou: Lieu; t: string; c?: string; fond?: string; taille?: number }
  | { b: "bouge"; id: string; vers: Partial<{ x: number; y: number; r: number; a: number; s: number; w: number; h: number }>; ms?: number; ease?: string }
  | { b: "change"; id: string; cle: string; svg: string }
  | { b: "eclate"; ou: Lieu; c: string; r?: number }
  | { b: "affiche"; t: string; c?: string }
  | { b: "secoue"; n: number } | { b: "son"; n: Son } | { b: "attend"; ms: number }
);

/** Largeur d'un texte, à peu près : assez pour couper une étiquette. */
export const large = (t: string, size: number) => [...t].reduce((n, c) => n + (/[MWmw]/.test(c) ? 0.84 : /[iIl.,:;'’ ]/.test(c) ? 0.3 : /[A-ZÉÈÀ0-9]/.test(c) ? 0.62 : 0.54), 0) * size;
export const cleLook = (l: Look) => `${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}`;
/** Les dessins déjà faits : un joueur se calcule une fois, pas à chaque toucher. */
const FAITS = new Map<string, string>();
export const fait = (cle: string, f: () => string) => { let s = FAITS.get(cle); if (s === undefined) { if (FAITS.size > 700) FAITS.clear(); FAITS.set(cle, (s = f())); } return s; };
type Pos = { h?: number; w?: number; ox?: number; oy?: number; r?: number; a?: number; z?: number; encre?: boolean };
type Pied = Omit<Tenue, "numero"> & { id?: string; z?: number; a?: number; r?: number };

export class Planche {
  pieces: Piece[] = []; art = new Map<string, string>(); private noms = new Set<string>(); private places = new Map<number, Lieu>(); private gens = new Map<number, (o: { pose?: Pose; mine?: Mine }) => { id: string; cle: string; svg: string }>();
  constructor(readonly m: SceneModel, readonly W: number, readonly H: number) {}
  get petit() { return this.W < 560; }
  /** Une taille qui suit l'écran : sur téléphone, sur grand écran. */
  t(a: number, b: number) { return this.petit ? a : b; }
  get mots() { return this.m.words; }
  get moi() { return this.m.seats.find((s) => s.me) ?? null; }
  /** L'équipe de celui qui regarde ; un spectateur est avec la première. */
  get nous(): Camp { return (this.moi?.team ?? 0) as Camp; }
  /** L'encre d'une équipe : la mienne est toujours cyan. */
  camp(t: number): Camp { return t === this.nous ? 0 : 1; }
  siens(t: number) { return this.m.seats.filter((s) => s.team === t); }
  siege(i: number | undefined) { return this.m.seats[i ?? 0] ?? this.m.seats[0]!; }
  matiere(code: string) { return this.m.subjects[code] ?? code; }
  /** Le nom court d'un sujet : son chapitre, sinon sa matière. */
  sujet(s: { topic: string; subject: string }) { return s.topic.replace(/^CEP ?: /, "").replace(/^./, (x) => x.toUpperCase()) || this.matiere(s.subject); }
  private nomme(id: string) { if (this.noms.has(id)) throw new Error(`pièce en double : ${id}`); this.noms.add(id); return id; }
  a(id: string) { return this.noms.has(id); }
  ou(id: string): Lieu { const x = this.pieces.find((i) => i.k !== "hot" && i.id === id) as Base | undefined; return x ? { x: x.x, y: x.y } : { x: this.W / 2, y: this.H / 2 }; }

  img(id: string, cle: string, art: string | (() => string), x: number, y: number, o: Pos) {
    const svg = typeof art === "string" ? art : fait(cle, art), d = dims(svg), h = o.h ?? (o.w! * d.h) / d.w, w = o.w ?? (h * d.w) / d.h; this.art.set(cle, svg);
    this.pieces.push({ k: "img", id: this.nomme(id), key: cle, x, y, w, h, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, r: o.r ?? 0, a: o.a ?? 1, z: o.z ?? 100, encre: !!o.encre });
  }
  /** Le fond, taillé à la mesure de l'écran. */
  fond(nom: string, svg: (W: number, H: number) => string) { const c = `fond:${nom}:${this.W}:${this.H}`; this.img("fond", c, () => svg(this.W, this.H), 0, 0, { w: this.W, ox: 0, oy: 0, z: 0 }); }
  txt(id: string, t: string, x: number, y: number, size: number, o: { c?: string; max?: number; ox?: number; oy?: number; z?: number; a?: number } = {}) { this.pieces.push({ k: "txt", id: this.nomme(id), t, x, y, size, c: o.c ?? E.encre, max: o.max ?? this.W, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, z: o.z ?? 200, a: o.a ?? 1 }); }
  box(id: string, x: number, y: number, w: number, h: number, c: string, o: { a?: number; z?: number } = {}) { this.pieces.push({ k: "box", id: this.nomme(id), x, y, w: Math.max(0.01, w), h: Math.max(0.01, h), c, a: o.a ?? 1, z: o.z ?? 90 }); }
  /** Une zone à toucher, jamais plus petite qu'un doigt. (x, y) : son centre. `serre` : ses voisines la touchent, elle garde sa taille ; le même choix est toujours proposé en grand à côté de la scène. */
  touche(x: number, y: number, w: number, h: number, choice: unknown, serre = false) { const d = serre ? 0 : 44; if (this.m.can) this.pieces.push({ k: "hot", x, y, w: Math.max(d, w), h: Math.max(d, h), choice }); }
  /** Une étiquette collée. */
  mot(id: string, t: string, x: number, y: number, size: number, o: { fond?: string; c?: string; max?: number; z?: number; ox?: number; a?: number } = {}) {
    const w = Math.min(o.max ?? 999, large(t, size) + size * 1.1), h = Math.round(size * 1.6), g = x - w * (o.ox ?? 0.5), z = o.z ?? 200;
    this.box(`${id}-f`, g, y - h / 2, w, h, o.fond ?? E.encre, { z, a: o.a }); this.txt(id, t, g + w / 2, y, size, { c: o.c ?? "#ffffff", max: w - size * 0.5, z: z + 1, a: o.a }); return w;
  }
  /** Mot ou nombre en lettres de bois, tenu dans `max` pixels. */
  gros(id: string, t: string, x: number, y: number, h: number, o: Lettrage & { max?: number; z?: number; a?: number; ox?: number; r?: number } = {}) {
    const { max, z, a, ox, r, ...q } = o, c = `gros:${t}:${JSON.stringify(q)}`, s = fait(c, () => lettres(t, 60, q)), d = dims(s), w = (h * d.w) / 60, k = max && w > max ? max / w : 1;
    this.img(id, c, s, x, y, { h: ((h * d.h) / 60) * k, z: z ?? 220, a, ox, r });
  }
  ballon(id: string, x: number, y: number, h: number, o: { z?: number; a?: number; r?: number } = {}) { this.img(id, "ballon", BALLON, x, y, { h, z: o.z ?? 400, ...o }); }
  /** Un joueur en pied ; (x, y) : là où il pose les pieds. */
  joueur(s: SceneSeat, x: number, y: number, h: number, o: Pied = {}) {
    const { id, z, a, r, ...tenue } = o, nom = id ?? `j${s.i}`, vu = (q: { pose?: Pose; mine?: Mine }) => { const t: Tenue = { numero: s.i + 1, camp: this.camp(s.team), ...tenue, ...q }, cle = `joueur:${cleLook(s.look)}:${JSON.stringify(t)}`; return { id: nom, cle, svg: fait(cle, () => joueur(s.look, t)) }; }, v = vu({});
    if (!id) this.gens.set(s.i, vu); this.img(nom, v.cle, v.svg, x, y, { h, oy: 0.96, z: z ?? 300, a, r });
  }
  tete(s: SceneSeat, x: number, y: number, h: number, o: { bord?: string; fond?: string; eteint?: boolean; mine?: Mine; camp?: Camp; id?: string; z?: number; a?: number } = {}) {
    const { id, z, a, ...l } = o, base = { camp: this.camp(s.team), bord: s.me ? E.jaune : E.encre, ...l }, nom = id ?? `t${s.i}`, vu = (q: { mine?: Mine }) => { const t = { ...base, ...(q.mine ? { mine: q.mine } : {}) }, cle = `portrait:${cleLook(s.look)}:${JSON.stringify(t)}`; return { id: nom, cle, svg: fait(cle, () => portrait(s.look, t)) }; }, v = vu({});
    if (!id && !this.gens.has(s.i)) this.gens.set(s.i, vu); this.img(nom, v.cle, v.svg, x, y, { h, z: z ?? 300, a });
  }
  /** Change la pose ou la mine d'un joueur visible ; rien s'il n'est pas dessiné. */
  prend(i: number | undefined, o: { pose?: Pose; mine?: Mine }): Temps[] { const v = this.gens.get(i ?? -1)?.(o); return v ? [{ b: "change", ...v }] : []; }
  /** Un joueur qu'on ne dessine pas, mais dont on sait où il joue. */
  situe(i: number, l: Lieu) { this.places.set(i, l); }
  /** Où se tient un joueur : la hauteur de ses mains, son portrait, ou le bord de la feuille s'il n'est pas dessiné. */
  chez(i: number | undefined): Lieu { const j = this.pieces.find((x): x is Img => x.k === "img" && x.id === `j${i}`); return j ? { x: j.x, y: j.y - j.h * 0.78 } : this.a(`t${i}`) ? this.ou(`t${i}`) : this.places.get(i ?? -1) ?? { x: this.W * 0.92, y: this.H * 0.5 }; }
  nom(s: SceneSeat) { return s.me ? this.mots.toi : s.short; }
  get bas() { return Math.round(Math.max(40, Math.min(this.t(50, 74), this.H * 0.17))); }
  /** Le ruban des joueurs, au bas : un portrait, un nom, un mot. Mon équipe à gauche, l'autre à droite. Rend la hauteur prise. */
  ruban(ligne: (s: SceneSeat) => string, o: { h?: number; qui?: SceneSeat[]; choix?: (s: SceneSeat) => unknown; vise?: number | null; eteint?: (s: SceneSeat) => boolean; /** Les portraits du ruban ne sont pas ceux qui jouent : la scène dessine les siens ailleurs. */ double?: boolean } = {}) {
    const h = o.h ?? this.bas, y = this.H - h, moi = this.moi, deux = !o.qui && new Set(this.m.seats.map((s) => s.team)).size > 1, tous = o.qui ?? this.m.seats, trie = (l: SceneSeat[]) => [...l.filter((s) => s === moi), ...l.filter((s) => s !== moi)], max = Math.max(2, Math.floor(this.W / this.t(58, 88)));
    const marge = (o.qui ?? this.m.seats).length > max ? this.t(20, 30) : 0, a = trie(tous.filter((s) => !deux || s.team === this.nous)), b = deux ? tous.filter((s) => s.team !== this.nous) : [], na = Math.min(a.length, Math.max(1, Math.ceil(max * (deux ? 0.5 : 1)))), nb = Math.min(b.length, max - na), vus = [...a.slice(0, na), ...b.slice(0, nb)], pas = Math.min((this.W - marge) / vus.length, this.t(82, 128)), debut = (this.W - pas * vus.length) / 2, th = h * 0.68, z = this.t(10, 13);
    this.box("ruban", 0, y, this.W, h + 1, E.encre, { z: 280 });
    vus.forEach((s, k) => {
      const x = debut + pas * (k + 0.5), g = x - pas / 2, encre = deux && this.camp(s.team) ? E.magenta : E.cyan; this.box(`ruban-e${s.i}`, g + 1, y, pas - 2, 4, o.vise === s.i ? E.jaune : encre, { z: 282 });
      this.tete(s, g + th * 0.5 + 3, y + h * 0.52, th, { eteint: o.eteint?.(s), z: 290, ...(o.double ? { id: `rt${s.i}` } : {}) }); const tx = g + th + 6, tw = pas - th - 8;
      this.txt(`ruban-q${s.i}`, ligne(s), tx, y + h * 0.36, z * 1.3, { c: E.jaune, max: tw, ox: 0, z: 291 }); this.txt(`ruban-n${s.i}`, this.nom(s), tx, y + h * 0.72, z, { c: s.me ? E.jaune : "#ffffff", max: tw, ox: 0, z: 292 });
      const c = o.choix?.(s); if (c !== undefined) this.touche(x, y + h / 2, pas, h, c);
    });
    if (tous.length > vus.length) this.txt("ruban-plus", `+${tous.length - vus.length}`, this.W - 3, y + 12, z, { c: E.ciel, ox: 1, z: 293 });
    return h;
  }
  /** Une rangée de grands boutons, au bas de la scène : les mêmes choix que dans le panneau. Rend la hauteur prise. */
  boutons(l: readonly { titre: string; sous?: string; choix?: unknown; on?: boolean; c?: string; eteint?: boolean }[], o: { h?: number } = {}) {
    const h = o.h ?? this.bas, y = this.H - h, w = this.W / l.length, q = this.t(14, 20); this.box("boutons", 0, y, this.W, h + 1, E.encre, { z: 280 });
    l.forEach((b, k) => { const x = w * (k + 0.5), c = b.eteint ? E.gris : b.on ? E.jaune : (b.c ?? E.mer), t = b.on ? E.encre : "#ffffff"; this.box(`bt${k}`, w * k + 3, y + 3, w - 6, h - 6, c, { z: 282 }); this.txt(`bt-t${k}`, b.titre, x, b.sous ? y + h * 0.37 : y + h / 2, q, { c: t, max: w - 14, z: 283 }); if (b.sous) this.txt(`bt-s${k}`, b.sous, x, y + h * 0.72, q * 0.76, { c: t, max: w - 12, z: 283 }); if (b.choix !== undefined && !b.eteint) this.touche(x, y + h / 2, w, h, b.choix); });
    return h;
  }
  /** Une carte à jouer de l'atelier : fond, bande de couleur, grand signe, deux lignes. */
  carte(id: string, x: number, y: number, w: number, h: number, o: { titre: string; sous?: string; coin?: string; c?: string; on?: boolean; eteint?: boolean; art?: { cle: string; svg: string }; z?: number; taille?: number }) {
    const c = o.eteint ? "#8b93ad" : (o.c ?? E.cyan), z = o.z ?? 120, q = o.taille ?? this.t(11, 15), pied = q * (o.sous ? 2.9 : 1.8);
    this.box(`${id}-o`, x - w / 2 + 3, y - h / 2 + 3, w, h, o.on ? E.jaune : E.voile, { z }); this.box(`${id}-c`, x - w / 2, y - h / 2, w, h, c, { z: z + 1 }); if (o.on) for (const [k, a] of [[0, [x - w / 2, y - h / 2, w, 4]], [1, [x - w / 2, y + h / 2 - 4, w, 4]], [2, [x - w / 2, y - h / 2, 4, h]], [3, [x + w / 2 - 4, y - h / 2, 4, h]]] as const) this.box(`${id}-b${k}`, a[0]!, a[1]!, a[2]!, a[3]!, E.jaune, { z: z + 6 });
    const reste = h - pied - 6; if (o.art && reste > 20) this.img(`${id}-a`, o.art.cle, o.art.svg, x, y - h / 2 + 4 + reste / 2, { h: Math.min(reste, w * 0.94 * (dims(o.art.svg).h / dims(o.art.svg).w)), z: z + 2, a: o.eteint ? 0.5 : 1 });
    this.box(`${id}-p`, x - w / 2 + (o.on ? 4 : 0), y + h / 2 - pied - (o.on ? 4 : 0), w - (o.on ? 8 : 0), pied, E.encre, { z: z + 3 });
    this.txt(`${id}-t`, o.titre, x, y + h / 2 - pied + q * 0.9 - (o.on ? 4 : 0), q, { c: "#ffffff", max: w - 8, z: z + 4 }); if (o.sous) this.txt(`${id}-s`, o.sous, x, y + h / 2 - q * 0.8 - (o.on ? 4 : 0), q * 0.92, { c: o.eteint ? "#c9d1e2" : E.jaune, max: w - 8, z: z + 4 });
    if (o.coin) this.gros(`${id}-n`, o.coin, x + w / 2 - 5, y - h / 2 + Math.min(h * 0.16, this.t(15, 24)), Math.min(h * 0.2, this.t(17, 28)), { ox: 1, c: "#ffffff", sous: E.encre, z: z + 5, max: w * 0.6 });
  }
}
export type Scene = { dessine(p: Planche): void; raconte(p: Planche, ev: SceneEvent[], apres: SceneModel): Temps[] };

/** Un échange à trente ne se raconte pas un par un : moi d'abord, puis les premiers. */
export function choisis(p: Planche, ev: SceneEvent[], ks: readonly string[], max = 4): SceneEvent[] { const l = ev.filter((e) => ks.includes(e.k)), moi = l.filter((e) => e.s !== undefined && p.siege(e.s).me), autres = l.filter((e) => !moi.includes(e)); return [...moi, ...autres.slice(0, max)]; }
export const dit = (ou: Lieu, t: string, o: { c?: string; fond?: string; taille?: number; avec?: boolean } = {}): Temps => ({ b: "dit", ou, t, c: o.c ?? E.encre, fond: o.fond ?? E.jaune, taille: o.taille, avec: o.avec });
export const ballon = (de: Lieu, a: Lieu, o: { ms?: number; haut?: number; h?: number; file?: string; avec?: boolean } = {}): Temps => ({ b: "vole", de, a, cle: "ballon", svg: BALLON, h: o.h ?? 24, ms: o.ms ?? 420, haut: o.haut, file: o.file, avec: o.avec });
export const etoile = (de: Lieu, a: Lieu): Temps => ({ b: "vole", de, a, cle: "etoile", svg: ETOILE, h: 26, ms: 420 });
export const attend = (ms: number): Temps => ({ b: "attend", ms });
export const son = (n: Son): Temps => ({ b: "son", n });
export const plus = (n: number | undefined) => `+${n ?? 0}`;
/** Le nom d'un joueur pour une annonce : « Toi », ou son prénom de combat. */
export const qui = (p: Planche, i: number | undefined) => p.nom(p.siege(i));
/** La couleur d'une annonce : la mienne en jaune, celle de mon équipe en cyan, l'autre en magenta. */
export const teinte = (p: Planche, i: number | undefined) => (p.siege(i).me ? { c: E.encre, fond: E.jaune } : p.camp(p.siege(i).team) ? { c: "#ffffff", fond: E.prune } : { c: "#ffffff", fond: E.mer });
/**
 * Les réponses ratées. La mienne d'abord, seule, et rien ne part : un mot, un genou à terre, un silence. Puis
 * celles des autres, d'un coup.
 */
export function rates(p: Planche, ev: SceneEvent[]): Temps[] {
  const l = ev.filter((e) => e.k === "rate" && e.s !== undefined), moi = l.find((e) => p.siege(e.s).me), autres = l.filter((e) => e !== moi).slice(0, 6), out: Temps[] = [];
  if (moi) out.push(son("rate"), ...p.prend(moi.s, { pose: "genou", mine: "peine" }), dit(p.chez(moi.s), p.mots.rate, { c: "#ffffff", fond: E.rouge, taille: p.t(17, 22) }), attend(620));
  if (autres.length) out.push(...autres.flatMap((e) => [...p.prend(e.s, { pose: "genou", mine: "peine" }), dit(p.chez(e.s), p.mots.rate, { c: "#ffffff", fond: E.gris, taille: p.t(11, 14), avec: true })]), attend(moi ? 420 : 520));
  return out;
}
/** Les réussites, l'une après l'autre ; les premières ont leur temps. */
export const reussites = (p: Planche, ev: SceneEvent[], ks: readonly string[], f: (e: SceneEvent, moi: boolean) => Temps[], max = 4): Temps[] => choisis(p, ev, ks, max).flatMap((e) => f(e, p.siege(e.s).me));
