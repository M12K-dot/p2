import type { RegleWords } from "@p2/game/src/royaume-des-regles/types";
import type { RoyaumeTexte } from "../../../i18n/royaume";

type Furtif = { play: { exit: string } };
/** Les mots que la page donne aux scènes. `f` : ceux de La Classe Furtive, pour les épreuves qu'elle prête au tournoi. */
export const motsDeScene = (r: RoyaumeTexte, f: Furtif): RegleWords => ({
  lang: r.lang, you: r.play.you, missed: r.play.missed, held: r.play.held, camps: r.camps, maisons: r.maisons, doors: r.act.door, royal: r.act.royal, topic: r.act.topic, points: r.act.gain,
  clauses: r.clauses, etals: r.etals, articles: r.articles, mondes: r.mondes, dossiers: r.dossiers, next: r.act.next, queen: r.queen,
  furtif: { you: r.play.you, unknown: "?", exit: f.play.exit, miss: r.play.missed, held: r.play.held },
});
