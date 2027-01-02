import "./perles.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie des Cent Cartes, telle que la page commune des parties l'ouvre. */
export const Cartes = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="cartes"><Play initial={initial} retour={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/cent-cartes"} /></div></AmbianceProvider>;
