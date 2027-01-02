import "./regles.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie du Royaume, telle que la page commune des parties l'ouvre. */
export const Royaume = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="regles"><Play initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/royaume-des-regles"} /></div></AmbianceProvider>;
