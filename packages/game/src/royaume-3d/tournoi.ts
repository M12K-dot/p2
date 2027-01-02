import type { royaume } from "@p2/pedagogy/client";
import type { FurtiveMode, SceneModel, SoundName } from "../furtive/types";
import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import type { Fait, Phase, Visee, Volume } from "../trois-d/types";
import type { OptionsRoyaume, VolumeRoyaume } from "./types";

type Vue = royaume.TournoiView;
export const TOURNOI = "le-grand-tournoi-des-jeux";
const vue = (m: RegleModel) => m.world as Vue, PROPRES = new Set(["epreuve-finie", "epreuve-ouvre", "couronnes"]);
const BRUITS: Partial<Record<SoundName, RegleSound>> = { tir: "glisse", touche: "pose", tache: "pose", rate: "faux", brise: "porte", ressort: "saut", alerte: "compte", papier: "carte", tampon: "sceau", cloche: "compte", balance: "levier", victoire: "victoire", defaite: "defaite", compte: "compte", indice: "flamme" };
/** L'épreuve en cours, telle que la scène de son propre jeu sait la lire. */
export const epreuve = (m: RegleModel, monde: unknown = vue(m).monde): RegleModel => ({ ...m, mode: vue(m).jeu.split("/")[1]!, world: monde, seats: m.seats.map((s) => ({ ...s, team: vue(m).team[s.i] ?? 0 })) });
const furtif = (m: RegleModel): SceneModel => { const { words, mode, ...x } = m; return { ...x, mode: mode as FurtiveMode, words: words.furtif }; };
/** Ce qui monte une scène : donné par le catalogue, pour que ce fichier n'en dépende pas. */
export type Monteur = (parent: HTMLElement, m: RegleModel, o: OptionsRoyaume) => Promise<VolumeRoyaume>;
/** Une épreuve prêtée par La Classe Furtive garde sa salle, ses élèves et son geste ; seuls ses bruits prennent ceux d'ici. */
/** Un récit entre deux épreuves tient en douze secondes : la dernière manche se presse un peu, et le rideau n'attend pas la fin des bravos. */
const SALLE = 4600, PRESSE = 1.45, pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const prete: Monteur = async (parent, m, o) => { const { monteFurtif } = await import("../furtive-3d"), v = await monteFurtif(parent, furtif(m), { ...o, sound: (n: SoundName) => o.sound(BRUITS[n] ?? "bois") } as never); return { ...v, set: (x) => v.set(furtif(x)), play: (e, n) => v.play(e, furtif(n)) }; };

/**
 * Le Grand tournoi en volume : chaque épreuve se joue dans le lieu et avec le geste de son propre jeu. Entre deux, un rideau
 * tombe sur la salle et se relève sur l'arène : les couronnes, puis la bannière suivante. Une seule scène vit à la fois.
 */
export async function monteTournoi(parent: HTMLElement, m0: RegleModel, o: OptionsRoyaume, maison: Monteur, avance: (m: RegleModel, arene: boolean) => Promise<void>): Promise<VolumeRoyaume> {
  let presse = false;
  let dernier = m0, cle = "", v: VolumeRoyaume | null = null, parti = false, occupe = false, premier = true, lent = false, phase: Phase = "attente", cadre: [number, number, number?, number?] = [0, 0], file: Promise<void> = Promise.resolve();
  const rideau = document.createElement("div"); rideau.style.cssText = "position:absolute;inset:-2px;z-index:3;transform:translateY(-102%);background:repeating-linear-gradient(90deg,#4a1f96 0 9%,#5a2aa8 9% 12.5%,#3d1880 12.5% 16%);border-bottom:10px solid #f0b43c;pointer-events:none"; rideau.setAttribute("aria-hidden", "true"); if (getComputedStyle(parent).position === "static") parent.style.position = "relative"; parent.appendChild(rideau);
  const tire = (bas: boolean) => new Promise<void>((r) => { const ms = o.reduced ? 1 : 250; rideau.style.transition = `transform ${ms}ms cubic-bezier(.5,0,.3,1)`; void rideau.offsetHeight; rideau.style.transform = bas ? "translateY(0)" : "translateY(-102%)"; setTimeout(r, ms + 20); });
  const suite = <T>(f: () => Promise<T>) => { const p = file.then(f); file = p.then(() => {}, (e) => { console.error(e); if (!parti) o.onRepli(); }); return p.catch(() => {}) as Promise<void>; };
  const nom = (m: RegleModel) => `${vue(m).k}/${vue(m).jeu}`;
  /** Démonte la scène en place et monte l'autre. `arene` : le moment entre deux épreuves. */
  const ouvre = async (m: RegleModel, arene: boolean) => {
    const k = arene ? "arene" : nom(m); if (k === cle || parti) return; lent ||= v?.niveau() === "legere"; v?.destroy(); v = null; cle = k;
    const ici: OptionsRoyaume = { ...o, allure: () => (presse && !arene ? PRESSE : 1), niveau: o.niveau ?? (lent ? "legere" : undefined), onImage: (l) => { if (cle === k && !parti) o.onImage(l); }, onRepli: () => { if (cle === k && !parti) o.onRepli(); }, progres: premier ? o.progres : undefined }, x = arene ? await maison(parent, m, ici) : await (vue(m).jeu.startsWith("classe-furtive/") ? prete : maison)(parent, epreuve(m), ici); premier = false;
    if (parti) { x.destroy(); return; } v = x; x.phase(phase); x.cadre(...cadre);
  };
  const montre = () => { if (!v || occupe || parti) return; if (cle === "arene" && phase === "fin") v.set(dernier); else if (cle === nom(dernier)) v.set(epreuve(dernier)); else void suite(async () => { if (occupe || cle === nom(dernier)) return; await ouvre(dernier, false); v?.set(epreuve(dernier)); }); };
  await ouvre(m0, false);
  return {
    set: (m) => { dernier = m; montre(); },
    play: (faits: Fait[], next) => suite(async () => {
      const avant = dernier, fin = faits.findIndex((e) => e.k === "epreuve-finie"), sien = (l: Fait[]) => l.filter((e) => !PROPRES.has(e.k)); dernier = next; occupe = true;
      try {
        if (fin < 0) { if (cle !== nom(next)) await ouvre(next, false); await v?.play(faits, epreuve(next)); return; }
        // la dernière manche de l'épreuve se voit jusqu'au bout, dans sa salle
        const clos = !faits.some((e) => e.k === "epreuve-ouvre"); void avance(avant, true).then(() => (clos ? undefined : avance(next, false))).catch(() => {});
        if (cle === nom(avant) && v) { presse = true; await Promise.race([v.play(sien(faits.slice(0, fin)), clos ? epreuve(next) : { ...epreuve(avant, vue(next).close ?? vue(avant).monde), can: false, pick: null }), pause(SALLE)]); }
        await tire(true); presse = false; await ouvre(avant, true); void tire(false); await v?.play(faits.filter((e) => PROPRES.has(e.k)), next); if (clos || parti) return;
        await tire(true); await ouvre(next, false); void tire(false); const reste = sien(faits.slice(fin)); if (reste.length) await v?.play(reste, epreuve(next));
      } finally { occupe = presse = false; if (cle !== "arene") v?.set(epreuve(dernier)); }
    }),
    resize: (w, h) => v?.resize(w, h), phase: (p) => { phase = p; if (!occupe || p !== "fin") v?.phase(p); }, vise: (x: Visee | null) => v?.vise(x) ?? null, cadre: (...x) => { cadre = x; v?.cadre(...x); }, entree: async () => { await v?.entree(); }, niveau: () => v?.niveau() ?? "moyenne",
    destroy: () => { parti = true; v?.destroy(); v = null; rideau.remove(); },
  } satisfies Volume<RegleModel>;
}
