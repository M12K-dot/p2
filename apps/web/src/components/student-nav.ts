import type { Messages } from "@/i18n/messages";
import type { NavItem } from "./nav-links";

/** Navigation de l'élève : la même partout, page « Mon compte » comprise. */
/** `worlds` : au moins un univers est ouvert. */
export const studentNav = (t: Messages, worlds = false): NavItem[] => [
  { href: "/eleve", label: t.studentNav.home, exact: true, icon: "accueil" },
  { href: "/eleve/jeux", label: t.studentNav.games, icon: "jeux" },
  ...(worlds ? [{ href: "/univers", label: t.studentNav.worlds, icon: "univers" as const }] : []),
  { href: "/eleve/memo", label: t.studentNav.memo, icon: "memo" },
  { href: "/eleve/recompenses", label: t.studentNav.rewards, icon: "recompenses" },
  { href: "/eleve/tournoi", label: t.studentNav.tournament, icon: "tournoi" },
  { href: "/eleve/classement", label: t.studentNav.leaderboard, icon: "classement" },
  { href: "/eleve/epreuve", label: t.studentNav.epreuve, icon: "exercices", menu: true },
  { href: "/eleve/classes", label: t.studentNav.classes, icon: "classes", menu: true },
  { href: "/eleve/famille", label: t.studentNav.family, icon: "famille", menu: true },
  { href: "/compte", label: t.studentNav.account, icon: "compte", menu: true },
];
