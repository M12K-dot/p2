import "@/components/univers/furtif/furtif.css";
import "@/components/univers/selection/selection.css";
import type { Viewport } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AmbianceProvider } from "@/components/univers/furtif/ambiance";
import { Play } from "@/components/univers/furtif/play";
import { AmbianceProvider as SelectionAmbiance } from "@/components/univers/selection/ambiance";
import { Play as SelectionPlay } from "@/components/univers/selection/play";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { matchView } from "@/server/univers/service";

export const viewport: Viewport = { themeColor: "#1d1420" };
export async function generateMetadata() { const { u } = await getU(); return { title: u.f.name }; }

/** Une partie. L'élève y joue ; l'enseignant qui l'a ouverte la regarde. */
export default async function Partie({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await requireUser({ roles: ["STUDENT", "TEACHER"] }), { locale } = await getU();
  // la partie d'un autre est traitée comme introuvable : on ne confirme pas qu'elle existe
  const v = await matchView(s.user.id, id, { lang: locale, open: true }).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  // chaque univers a son propre écran de jeu
  if (v!.universe === "selection") return <SelectionAmbiance><div className="cratere"><SelectionPlay key={id} initial={v!} back={v!.me === null ? `/enseignant/parties/${id}` : "/univers/selection"} /></div></SelectionAmbiance>;
  return <AmbianceProvider><div className="furtif">{<Play key={id} initial={v!} back={v!.me === null ? `/enseignant/parties/${id}` : "/univers/classe-furtive"} />}</div></AmbianceProvider>;
}
