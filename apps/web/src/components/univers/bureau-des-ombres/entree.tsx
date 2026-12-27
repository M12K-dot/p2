import "./bureau.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie du Bureau, telle que la page commune des parties l'ouvre. */
export const Bureau = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="ombres"><Play initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/bureau-des-ombres"} /></div></AmbianceProvider>;
