"use client";
import type { ComponentType } from "react";
import { useLocale } from "@/i18n/client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { CLE, merge, type Cle, type Draft } from "./choix";
import { Championnat, Commande, Consigne, Defi, Duel, GrandDuel, Jury, Panier } from "./panneaux-a";
import { Chef, Innovation, Marche, Mystere, Pression, Recette, Specialites } from "./panneaux-b";
import type { Panneau } from "./pieces";

const PANNEAUX: Record<Cle, ComponentType<Panneau>> = { defi: Defi, panier: Panier, jury: Jury, duel: Duel, commande: Commande, pression: Pression, chef: Chef, mystere: Mystere, recette: Recette, innovation: Innovation, marche: Marche, consigne: Consigne, specialites: Specialites, championnat: Championnat, grand: GrandDuel };
/** Le panneau d'un mode : tout ce que montre la scène, écrit et touchable, pour qui préfère lire. */
export function Choix({ v, d, set, can }: { v: MatchView; d: Draft; set: (d: Draft) => void; can: boolean }) {
  const lang = useLocale(), P = PANNEAUX[CLE[v.mode]!];
  if (!v.world) return null;
  return <P v={v} d={d} met={(part) => set(merge(v, d, part))} can={can} sujet={(c, n) => [shortSubject(c, v.subjects[c] ?? c, lang), n].filter(Boolean).join(", ")} />;
}
