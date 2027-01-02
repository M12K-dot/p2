"use client";
import type { MatchView } from "@/server/univers/service";
import { AmbianceProvider } from "./ambiance";
import { Play } from "./play";

/** Une partie du Domaine, avec son décor et ses sons. */
export default function PartieDomaine({ initial }: { initial: MatchView }) {
  return <AmbianceProvider><div className="domaine"><Play key={initial.id} initial={initial} back={initial.me === null ? `/enseignant/parties/${initial.id}` : "/univers/domaine"} /></div></AmbianceProvider>;
}
