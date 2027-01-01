import "./plateau.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie du Grand Plateau, telle que la page commune des parties l'ouvre. */
export const Plateau = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="plateau"><Play initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/grand-plateau"} /></div></AmbianceProvider>;
