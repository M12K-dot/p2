import type { cartes } from "@p2/pedagogy/client";
import type { CartesTexte } from "@/i18n/cent-cartes";
import type { MatchView } from "@/server/univers/service";

type Fait = MatchView["log"][number]["events"][number];
export const nombre = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
/** À quel camp est arrivé un fait : au mien, à celui d'en face, ou à une couleur pour qui regarde. */
const campDe = (v: MatchView, e: number, mien: string, eux: string, rouge: string, bleu: string) => { const moi = v.me === null ? null : (v.world as { monCamp?: number } | null)?.monCamp ?? 0; return moi === null ? (e === 0 ? rouge : bleu) : e === moi ? mien : eux; };
/** {n:carte:cartes} accorde le mot : 1 carte, 3 cartes. */
const remplis = (t: string, n: Record<string, number>, m: Record<string, string>) => t.replace(/\{(\w):([^:}]+):([^}]+)\}/g, (_, k: string, un: string, des: string) => `${nombre(n[k] ?? 0)} ${Math.abs(n[k] ?? 0) > 1 ? des : un}`).replace(/\{(\w+)\}/g, (_, k: string) => m[k] ?? (k in n ? nombre(n[k]!) : ""));

/** La manche en phrases : pour lire ce que la scène montre, et pour qui ne la voit pas. Mon propre résultat vient en tête. */
export function raconter(v: MatchView, faits: readonly Fait[], g: CartesTexte): string[] {
  const dits = g.faits[v.mode] ?? {}, nom = (i?: number) => (i === undefined ? g.nom : v.seats[i]?.short ?? ""), face = v.mode === "le-duel-de-reflexes" ? (v.world as cartes.DuelView | null)?.face ?? null : null;
  const l = faits.flatMap((x) => {
    if (x.k === "retenue") return v.me === null ? [] : [{ moi: true, t: g.retenue }];
    // une carte prise à une autre table ne me regarde pas
    if (v.mode === "le-duel-de-reflexes" && v.me !== null && x.s !== v.me && x.s !== face) return [];
    const p = dits[x.k]; if (!p) return [];
    const moi = x.s !== undefined && x.s === v.me, sur = x.o !== undefined && x.o === v.me && typeof p !== "string" && p[2] !== undefined, texte = typeof p === "string" ? p : moi ? p[0] : sur ? p[2]! : p[1];
    const c = v.mode === "la-carte-surprise" ? g.defi.effets[x.x ?? ""]?.[0] ?? "" : nombre((x.t ?? 0) + 1), o = x.o ?? 0;
    const camp = x.k === "etendard" ? campDe(v, o, g.camps.ici, g.camps.face, g.camps.rouge, g.camps.bleu) : x.k === "natte-vide" ? (o === 2 ? g.camps.egal : campDe(v, o, g.camps.nous, g.camps.eux, g.camps.aRouge, g.camps.aBleu)) : "";
    return [{ moi: moi || sur, t: remplis(texte, { n: x.n ?? 0, t: x.t ?? 0 }, { a: nom(x.s), b: x.o === v.me && v.me !== null ? g.salle.toi : nom(x.o), c, camp, x: x.x ?? "" }) }];
  });
  // à beaucoup, on garde ce qui me touche, puis les premières lignes
  return [...l.filter((x) => x.moi), ...l.filter((x) => !x.moi)].slice(0, 12).map((x) => x.t);
}

/** Une ligne d'état par mode, à côté de la manche. */
export function etat(v: MatchView, g: CartesTexte): string[] {
  const h = g.hud, me = v.me, w = v.world as never; if (!v.world || me === null) return [];
  switch (v.mode) {
    case "la-memoire-eclair": { const x = w as cartes.EclairView; return [h.ouvertes(x.ouvertes[me]!, x.cartes)]; }
    case "le-signal": { const x = w as cartes.SignalView; return [h.lanternes(x.lampes[me]!, x.but)]; }
    case "le-duel-de-reflexes": { const x = w as cartes.DuelView; return [h.duel(x.pris[me]!, x.face === null ? 0 : x.pris[x.face] ?? 0)]; }
    case "la-serie-incomplete": { const x = w as cartes.SerieView; return [h.frises(x.murs.filter((m) => m >= x.but).length)]; }
    case "le-memo-collectif": { const x = w as cartes.CollectifView; return [h.lampes(x.lampes, x.but)]; }
    case "le-classement-eclair": { const x = w as cartes.ClassementEclairView; return [h.marche(x.marches[me]!, x.but)]; }
    case "la-bataille-des-cartes": { const x = w as cartes.BatailleView, n = (e: number) => x.etendards[e as 0 | 1]!.filter((t) => t > 0).length; return [h.etendards(n(x.monCamp), n(1 - x.monCamp))]; }
    case "le-tournoi-de-memoire": { const x = w as cartes.TournoiMemoireView; return [x.finale[me] ? h.grande : h.repeches, h.pts(x.points[me]!)]; }
    case "le-champion-contre-tous": { const x = w as cartes.ChampionView; return [h.pts(x.score[me]!), ...(x.champion === me ? [h.couronne] : [])]; }
    case "le-grand-karuta": { const x = w as cartes.KarutaView, n = (e: 0 | 1) => x.camps.reduce((a, c) => a + c[e], 0); return [h.nattes(n(x.monCamp as 0 | 1), n((1 - x.monCamp) as 0 | 1))]; }
    default: return [h.pts((w as { score: number[] }).score[me] ?? 0)];
  }
}
