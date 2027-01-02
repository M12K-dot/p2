import type { MatchView } from "@/server/univers/service";
import { AmbianceEcole } from "./ambiance";
import "./ecole.css";
import { Play } from "./play";

/** Une partie du lycée. L'enseignant qui regarde la sienne revient à sa fiche ; les autres, au hall. */
export default function PartieEcole({ initial, teacher }: { initial: MatchView; teacher: boolean }) {
  return <AmbianceEcole><div className="ecole"><Play key={initial.id} initial={initial} back={teacher ? `/enseignant/parties/${initial.id}` : "/univers/ecole-des-jeux"} /></div></AmbianceEcole>;
}
