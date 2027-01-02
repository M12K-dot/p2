import type { RegleModel, RegleSound } from "../royaume-des-regles/types";
import { monte, montage, precharge, type Catalogue } from "../trois-d/monte";
import { FICHIERS } from "./fichiers";
import { CacheeScene } from "./cachee";
import { CreateurScene } from "./createur";
import { BanniereScene } from "./banniere";
import { AlliancesScene } from "./alliances";
import { ContratScene } from "./contrat";
import { HandicapScene } from "./handicap";
import { HasardScene } from "./hasard";
import { IncompleteScene } from "./incomplete";
import { InconnuScene } from "./inconnu";
import { MaitreScene } from "./maitre";
import { MarcheScene } from "./marche";
import { InverseScene } from "./inverse";
import { PariScene } from "./pari";
import { RealiteScene } from "./realite";
import type { DitRoyaume, OptionsRoyaume } from "./types";
import { TOURNOI, epreuve, monteTournoi } from "./tournoi";
import { VeriteScene } from "./verite";

export * from "./types";
/** Les modes du Royaume des Règles qui se jouent en volume. La page en tient la liste dans `types.ts`, sans rien charger. */
export const CATALOGUE: Catalogue<RegleModel, RegleSound, DitRoyaume> = {
  univers: "royaume", fichiers: FICHIERS,
  modes: {
    "le-jeu-inconnu": () => montage({ charge: { salle: "salle", jeu: "inconnu", cour: "cour", fete: "public" }, poids: 752_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new InconnuScene(r, p, x, o) }),
    "la-double-verite": () => montage({ charge: { couloir: "couloir", portes: "portes", cour: "cour", fete: "public" }, poids: 777_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new VeriteScene(r, p, x, o) }),
    "la-regle-cachee": () => montage({ charge: { lieu: "remparts", jeu: "porte", cour: "cour", fete: "public" }, poids: 690_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new CacheeScene(r, p, x, o) }),
    "le-jeu-inverse": () => montage({ charge: { lieu: "tour", jeu: "inverse", cour: "cour", fete: "public" }, poids: 722_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new InverseScene(r, p, x, o) }),
    "le-jeu-sans-hasard": () => montage({ charge: { salle: "jardin", jeu: "semailles", cour: "cour", fete: "public" }, poids: 739_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new HasardScene(r, p, x, o) }),
    "le-pari-intellectuel": () => montage({ charge: { lieu: "foire", jeu: "maillet", cour: "cour", fete: "public" }, poids: 628_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new PariScene(r, p, x, o) }),
    "le-contrat": () => montage({ charge: { lieu: "chancellerie", jeu: "contrat", cour: "cour", fete: "public" }, poids: 598_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new ContratScene(r, p, x, o) }),
    "la-partie-a-handicap": () => montage({ charge: { lieu: "chemin", jeu: "course", cour: "cour", fete: "public" }, poids: 588_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new HandicapScene(r, p, x, o) }),
    "le-marche-des-regles": () => montage({ charge: { lieu: "marche", jeu: "ecus", cour: "cour", fete: "public" }, poids: 770_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new MarcheScene(r, p, x, o) }),
    "le-createur-de-jeu": () => montage({ charge: { lieu: "atelier", jeu: "jouets", cour: "cour", fete: "public" }, poids: 786_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new CreateurScene(r, p, x, o) }),
    "le-jeu-des-alliances": () => montage({ charge: { lieu: "etang", jeu: "lampions", cour: "cour", fete: "public" }, poids: 717_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new AlliancesScene(r, p, x, o) }),
    "le-jeu-a-information-incomplete": () => montage({ charge: { lieu: "archives", jeu: "plumeau", cour: "cour", fete: "public" }, poids: 750_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new IncompleteScene(r, p, x, o) }),
    "le-defi-du-maitre-du-jeu": () => montage({ charge: { lieu: "horloge", jeu: "leviers", cour: "cour", fete: "public" }, poids: 695_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new MaitreScene(r, p, x, o) }),
    "la-realite-inversee": () => montage({ charge: { lieu: "observatoire", jeu: "monde", cour: "cour", fete: "public" }, poids: 622_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new RealiteScene(r, p, x, o) }),
    // l'arène, entre deux épreuves : chaque épreuve, elle, se joue avec les fichiers de son propre jeu
    "le-grand-tournoi-des-jeux": () => montage({ charge: { lieu: "arene", jeu: "bannieres", cour: "cour", fete: "public" }, poids: 727_000, scene: (r, p, x: RegleModel, o: OptionsRoyaume) => new BanniereScene(r, p, x, o) }),
  },
};
const monteSeul = (parent: HTMLElement, m: RegleModel, o: OptionsRoyaume) => monte(parent, CATALOGUE, m.mode, m, o);
/** Pendant l'attente des joueurs : les fichiers du mode, sans rien monter. Au tournoi, l'arène ; l'épreuve, elle, n'est pas encore tirée. */
export const prechargeRoyaume = (m: RegleModel) => precharge(CATALOGUE, m.mode, m);
/** Pendant la dernière manche d'une épreuve : les fichiers de l'arène, puis ceux de l'épreuve suivante. */
const avanceTournoi = async (m: RegleModel, arene: boolean) => { if (arene) return prechargeRoyaume(m); const x = epreuve(m); if ((m.world as { jeu: string }).jeu.startsWith("classe-furtive/")) await (await import("../furtive-3d")).prechargeFurtif(x as never); else await prechargeRoyaume(x); };
export const monteRoyaume = (parent: HTMLElement, m: RegleModel, o: OptionsRoyaume) => (m.mode === TOURNOI ? monteTournoi(parent, m, o, monteSeul, avanceTournoi) : monteSeul(parent, m, o));
