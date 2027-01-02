import "./cites.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie des Cités Libres, telle que la page commune des parties l'ouvre. */
export const Cites = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="cites"><Play initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/cites-libres"} /></div></AmbianceProvider>;
