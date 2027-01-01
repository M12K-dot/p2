"use client";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie de L'Âge de l'Étincelle, avec son décor et ses sons. */
export default function PartieEtincelle({ initial }: { initial: MatchView }) {
  return <AmbianceProvider><div className="etincelle"><Play key={initial.id} initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/age-de-l-etincelle"} /></div></AmbianceProvider>;
}
