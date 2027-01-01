import "./comptoir.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie du Comptoir, telle que la page commune des parties l'ouvre. */
export const Comptoir = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="comptoir"><Play initial={initial} retour={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/grand-comptoir"} /></div></AmbianceProvider>;
