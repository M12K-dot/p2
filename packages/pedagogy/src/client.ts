/**
 * Point d'entrée pour le navigateur : lire et réécrire une saisie, rien
 * d'autre. Les générateurs et les réponses attendues restent sur le serveur.
 */
export { evalPoly } from "./expr";
export { formatPoly, formatReal } from "./format";
export { parseRootSet, parseSingle } from "./answers";
export { formatDecimal, readError, readThousands } from "./reading";
export { arity, tryClaim, type Claim, type Trial } from "./claims";
export { ARCADE_PREFIX, isExtraChapter } from "./arcade/prefix";
// Physique et chimie : de quoi faire réagir un plateau sous les doigts. Lois et écritures seulement, aucune réponse.
export { GATES, solveCircuit, type CompKind, type Gate, type Placed } from "./circuit";
export { VALENCE, parseMol, type Mol } from "./molecule";
export type { LabView } from "./labo";
export { fighterOf, shortName, type Fighter, type Look } from "./fighters";
export { auraOf } from "./tournament";
// Univers de jeu : les vues et les plans dessinés à l'écran. Les moteurs eux-mêmes restent sur le serveur.
export { DOORS, FLOOR, MISSIONS, ROOMS } from "./univers/mission";
export { PARTS } from "./univers/cible";
export { SHAPES } from "./univers/moteur";
export { PLACES, PLACE_AT, STREETS } from "./univers/furtif/traque";
export { FAR, LANES, MACHINES } from "./univers/furtif/professeur";
export { FITS, STAGES, TOOLS } from "./univers/furtif/ile";
export { SHOPS } from "./univers/furtif/traitre";
export { MOVES, worth } from "./univers/furtif/conseil";
export { ACTS, EDGE, FRONTS } from "./univers/furtif/bataille";
export type { BatailleChoice, BatailleView, ElitesView, ExamenView, Front, IleView, Lane, Place, ProfesseurView, Shop, Stage, Stance, SurvivantView, Thrust, Tool, TraitreView, TraqueView, CasiersView } from "./univers";
export { FURTIF_RANKS, rankOf } from "./univers/avancee";
// La Sélection : portée des tirs, dessinée sous le doigt avant de tirer.
export { SIDE, WALL, reach } from "./univers/selection/mur";
export type { CentView, ClassementView, RoiView, PuitsView, EveilView, VolView, Talent, DoubleView, PacteView, LigueView, ContratView, CinqView, DernierView, Heat, GenieView, RevancheView, DeuxView, EgosView, PremiereView, Shot, TroisView } from "./univers/selection";
export type { CampsView, CibleView, ClassesView, DefensesView, Ev, InfiltrationView, MissionKind, MissionView, Part, Room, AnswerShape } from "./univers";
// Le Domaine : les vues seulement.
export type * as domaine from "./univers/domaine/client";
// Les Trois Épreuves
export { GESTES, bat, type Geste } from "./univers/trois-epreuves/eliminatoires";
export { raccourci } from "./univers/trois-epreuves/foret";
export { ROLES, TERRAINS, type RolePorteur, type Terrain } from "./univers/trois-epreuves/livraison";
export { OBJETS, type Objet } from "./univers/trois-epreuves/voile";
export { VOIES, type Notes, type Voie } from "./univers/trois-epreuves/promotion";
export type { EcritView, EliminatoiresView, ForetView, GuetView, LivraisonView, ParcheminsView, PiegesView, PromotionView, RelaisView, Signe, StrategieView, TournoiView, VoileView, Ligne } from "./univers";
// Le Bureau des Ombres : listes, carte et vues, rangées sous un seul nom.
export * as ombres from "./univers/bureau-des-ombres/client";
// Les Cités Libres : la carte, le monde qui dure et les vues, sans aucun moteur de partie.
export * as cites from "./univers/cites-libres/client";
// L'Âge de l'Étincelle : les vues seulement, les règles restent sur le serveur.
export { chantierDe, type Cite } from "./univers/age-de-l-etincelle/etages";
export type { CatastropheView, ChaineView, CivilisationView, CommerceView, ConseilView, EnergieView, EtincelleMode, GrandeInventionView, IndustrieView, MarcheView, RevolutionView, ExpeditionView, InventionsView, LaboratoireView, RenaissanceView, RessourcesView } from "./univers";
export * as sceaux from "./univers/academie-des-sceaux/client";
export * as royaume from "./univers/royaume-des-regles/client";
export * as comptoir from "./univers/grand-comptoir/client";
// Le Grand Plateau : formes des plateaux et vues, sans aucun moteur.
export * as plateau from "./univers/grand-plateau/client";
// Les Cent Cartes : la forme des vues et des défis, sans aucun moteur.
export * as cartes from "./univers/cent-cartes/client";
export * as six from "./univers/six-sur-le-terrain/client";
// L'Atelier d'Or : listes et vues, rangées sous un seul nom.
export * as atelier from "./univers/atelier-d-or/client";
// Le Lycée Sang-Froid : ses vues, ses noms de règles et les calculs que l'écran peut montrer.
export * as ecole from "./univers/ecole-des-jeux/client";
