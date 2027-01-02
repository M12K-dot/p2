import "./atelier.css";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie de L'Atelier, telle que la page commune des parties l'ouvre. */
export const Atelier = ({ initial }: { initial: MatchView }) => <AmbianceProvider><div className="orfevre"><Play initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/atelier-d-or"} /></div></AmbianceProvider>;
