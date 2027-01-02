import "./hangar.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Un match de cet univers, tel que la page commune des parties l'ouvre. */
export const Hangar = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="hangar"><Play initial={initial} retour={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/six-sur-le-terrain"} /></div></AmbianceProvider>;
