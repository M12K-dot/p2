/**
 * Une image de jeu, décrite sans la dessiner : une liste de pièces, chacune avec son nom.
 * Les scènes sont des fonctions pures (la vue de la partie → un plan, les faits d'une manche → des
 * temps). Phaser pose le plan, puis glisse chaque pièce de son ancienne place à la nouvelle ; les
 * essais, eux, lisent le même plan sans navigateur.
 */
import type { Look } from "./athlete";
import { bust, framed, type AthleteOptions, FRAME } from "./athlete";
import { BALL, BIB, C, HOTBALL, ledSvg, wordSvg } from "./piste";

export type SelectionMode = "premiere-selection" | "selection-des-100" | "match-3-contre-3" | "duel-2-contre-2" | "duel-des-egos" | "classement-des-egos"
  | "roi-contre-tous" | "zone-des-repeches" | "test-d-eveil" | "vol-de-talent" | "double-elimination" | "alliance-temporaire"
  | "ligue-des-academies" | "contrat-des-academies" | "match-des-5-meilleurs" | "dernier-ego" | "defi-du-genie" | "revanche";
export type SceneSeat = { i: number; short: string; look: Look; me: boolean; team: number; ready: boolean };
export type SceneEvent = { k: string; s?: number; o?: number; t?: number; n?: number; x?: string };
export type SceneModel = {
  mode: SelectionMode; world: unknown; seats: SceneSeat[]; me: number | null; /** Vrai quand le joueur peut toucher la scène. */ can: boolean;
  /** Choix en cours ou confirmé du joueur. */ pick: unknown; /** Choix visibles des coéquipiers. */ picks: { seat: number; choice: unknown }[];
  /** La partie est finie, et je l'ai gagnée ou non. */ fin?: { gagne: boolean }; subjects: Record<string, string>; /** Mots criés par le stade, déjà traduits. */ words: Record<string, string>;
};
export type SoundName = "tir" | "impact" | "but" | "rate" | "gong" | "foule" | "sifflet" | "pas" | "monte" | "brise" | "toucher" | "compte" | "victoire" | "defaite" | "feu";

type Base = { id: string; x: number; y: number; z: number; a: number };
export type Img = Base & { k: "img"; key: string; w: number; h: number; ox: number; oy: number; r: number };
export type Txt = Base & { k: "txt"; t: string; size: number; c: string; max: number; ox: number; oy: number; weight: number };
export type Box = Base & { k: "box"; w: number; h: number; c: string };
export type Hot = { k: "hot"; x: number; y: number; w: number; h: number; choice: unknown };
export type Item = Img | Txt | Box | Hot;

export type Spot = { x: number; y: number };
/** Un temps du récit. `with` : le suivant part en même temps. */
export type Beat = { with?: boolean } & (
  | { b: "ball"; from: Spot; to: Spot; hot?: boolean; high?: number; ms?: number; size?: number }
  | { b: "ring"; at: Spot; c: string; size?: number }
  | { b: "pop"; at: Spot; t: string; c?: string; size?: number }
  | { b: "move"; id: string; to: Partial<{ x: number; y: number; r: number; a: number; s: number }>; ms?: number; ease?: string }
  | { b: "skin"; id: string; key: string; svg: string }
  | { b: "cry"; t: string; c?: string; bg?: string }
  | { b: "shake"; n: number } | { b: "flash"; c: string } | { b: "sound"; n: SoundName } | { b: "wait"; ms: number }
);

/** Largeur d'un texte, à peu près : assez pour couper une étiquette. */
export const wide = (t: string, size: number) => [...t].reduce((n, c) => n + (/[MWmw]/.test(c) ? 0.86 : /[iIl.,:;'’ ]/.test(c) ? 0.3 : /[A-ZÉÈÀ0-9]/.test(c) ? 0.66 : 0.56), 0) * size;
const dims = (s: string) => { const m = /width="([\d.]+)" height="([\d.]+)"/.exec(s)!; return { w: Number(m[1]), h: Number(m[2]) }; };
const lookKey = (l: Look) => `${l.hair}${l.hairColor}${l.skin}${l.eyes}${l.mark}${l.outfit}`;

export class Plan {
  items: Item[] = []; art = new Map<string, string>(); background: string = C.nuit;
  constructor(readonly m: SceneModel, readonly W: number, readonly H: number) {}
  /** Écran de téléphone. */
  get small() { return this.W < 560; }
  private name(id: string) { if (this.items.some((x) => x.k !== "hot" && x.id === id)) throw new Error(`pièce en double : ${id}`); return id; }
  at(id: string): Spot { const x = this.items.find((i) => i.k !== "hot" && i.id === id) as Base | undefined; return x ? { x: x.x, y: x.y } : { x: this.W / 2, y: this.H / 2 }; }
  has(id: string) { return this.items.some((i) => i.k !== "hot" && i.id === id); }

  /** Une image, à `h` pixels de haut (ou `w` de large). */
  img(id: string, key: string, svg: string, x: number, y: number, o: { h?: number; w?: number; ox?: number; oy?: number; r?: number; a?: number; z?: number }) {
    const d = dims(svg), h = o.h ?? (o.w! * d.h) / d.w, w = o.w ?? (h * d.w) / d.h; this.art.set(key, svg);
    this.items.push({ k: "img", id: this.name(id), key, x, y, w, h, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, r: o.r ?? 0, a: o.a ?? 1, z: o.z ?? 100 });
  }
  txt(id: string, t: string, x: number, y: number, size: number, o: { c?: string; max?: number; ox?: number; oy?: number; z?: number; a?: number; weight?: number } = {}) {
    this.items.push({ k: "txt", id: this.name(id), t, x, y, size, c: o.c ?? C.chaux, max: o.max ?? this.W, ox: o.ox ?? 0.5, oy: o.oy ?? 0.5, z: o.z ?? 200, a: o.a ?? 1, weight: o.weight ?? 800 });
  }
  box(id: string, x: number, y: number, w: number, h: number, c: string, o: { a?: number; z?: number } = {}) { this.items.push({ k: "box", id: this.name(id), x, y, w, h, c, a: o.a ?? 1, z: o.z ?? 90 }); }
  hot(x: number, y: number, w: number, h: number, choice: unknown) { if (this.m.can) this.items.push({ k: "hot", x, y, w: Math.max(44, w), h: Math.max(44, h), choice }); }
  /** Étiquette pleine, centrée. */
  tag(id: string, t: string, x: number, y: number, size: number, o: { bg?: string; fg?: string; max?: number; z?: number; ox?: number } = {}) {
    const w = Math.min(o.max ?? 999, wide(t, size) + size), h = Math.round(size * 1.6), left = x - w * (o.ox ?? 0.5), z = o.z ?? 200;
    this.box(`${id}-fond`, left, y - h / 2, w, h, o.bg ?? C.chaux, { z }); this.txt(id, t, left + w / 2, y, size, { c: o.fg ?? C.nuit, max: w - size * 0.5, z: z + 1 }); return w;
  }
  /** Mot en couloirs, tenu dans `max` pixels. */
  word(id: string, t: string, x: number, y: number, h: number, o: { colors?: readonly string[]; max?: number; z?: number; a?: number; ox?: number; gap?: number } = {}) {
    const s = wordSvg(t, o.colors, o.gap === undefined ? undefined : { gap: o.gap }), d = dims(s), H = h * (d.h / 100), w = (H * d.w) / d.h, k = o.max && w > o.max ? o.max / w : 1;
    this.img(id, `mot:${t}:${(o.colors ?? []).join("")}:${o.gap ?? ""}`, s, x, y, { h: H * k, z: o.z ?? 150, a: o.a, ox: o.ox });
  }
  led(id: string, t: string, x: number, y: number, h: number, o: { on?: string; z?: number } = {}) { this.img(id, `led:${t}:${o.on ?? ""}`, ledSvg(t, o.on), x, y, { h, z: o.z ?? 150 }); }
  ball(id: string, x: number, y: number, h: number, o: { hot?: boolean; z?: number } = {}) { this.img(id, o.hot ? "ballon-feu" : "ballon", o.hot ? HOTBALL : BALL, x, y, { h: o.hot ? h * 1.5 : h, z: o.z ?? 400, oy: o.hot ? 0.66 : 0.5 }); }
  /** Un joueur en pied ; (x, y) sont ses pieds. */
  body(s: SceneSeat, x: number, y: number, h: number, o: AthleteOptions & { id?: string; z?: number; a?: number } = {}) {
    const { id, z, a, ...look } = o, full = { bib: BIB[0], n: s.i + 1, ...look }; this.img(id ?? `j${s.i}`, bodyKey(s.look, full), framed(s.look, full), x, y, { h: h * FRAME.grow, ox: 0.5, oy: FRAME.foot, z: z ?? 300 + Math.round(y / 10), a });
  }
  bust(s: SceneSeat, x: number, y: number, h: number, o: { bib?: string; ring?: string; back?: string; out?: boolean; flip?: boolean; id?: string; z?: number; a?: number } = {}) {
    const { id, z, a, ...look } = o; this.img(id ?? `b${s.i}`, `buste:${lookKey(s.look)}:${JSON.stringify(look)}`, bust(s.look, look), x, y, { h, z: z ?? 200, a });
  }
  name1(s: SceneSeat, x: number, y: number, size: number, o: { max?: number; z?: number; bg?: string; fg?: string } = {}) { return this.tag(`nom${s.i}`, s.me ? this.m.words.you! : s.short, x, y, size, { bg: o.bg ?? (s.me ? C.citron : C.chaux), fg: o.fg ?? C.nuit, max: o.max, z: o.z ?? 460 }); }
  subject(code: string) { return this.m.subjects[code] ?? code; }
}
export const bodyKey = (l: Look, o: AthleteOptions) => `corps:${lookKey(l)}:${JSON.stringify(o)}`;
/** Change la pose d'un joueur pendant le récit. */
export const pose = (s: SceneSeat, o: AthleteOptions, id = `j${s.i}`): Beat => { const full = { bib: BIB[0], n: s.i + 1, ...o }; return { b: "skin", id, key: bodyKey(s.look, full), svg: framed(s.look, full) }; };
export type Scene = { draw(p: Plan): void; tell(p: Plan, ev: SceneEvent[], next: SceneModel): Beat[] };
export const seatOf = (m: SceneModel, i: number | undefined) => m.seats[i ?? 0] ?? m.seats[0]!;
