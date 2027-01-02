import "@/components/univers/furtif/furtif.css";
import "@/components/univers/trois-epreuves/epreuves.css";
import "@/components/univers/selection/selection.css";
import "@/components/univers/age-de-l-etincelle/etincelle.css";
import "@/components/univers/academie-des-sceaux/academie.css";
import "@/components/univers/domaine/domaine.css";
import type { Viewport } from "next";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { z } from "zod";
import { Atelier } from "@/components/univers/atelier-d-or/porte";
import { Bureau } from "@/components/univers/bureau-des-ombres/porte";
import { Cites } from "@/components/univers/cites-libres/porte";
import { AmbianceProvider as AcademieAmbiance } from "@/components/univers/academie-des-sceaux/ambiance";
import { Play as AcademiePlay } from "@/components/univers/academie-des-sceaux/play";
import { Plateau } from "@/components/univers/grand-plateau/porte";
import { Cartes } from "@/components/univers/cent-cartes/porte";
import PartieDomaine from "@/components/univers/domaine/partie";
import { AmbianceProvider } from "@/components/univers/furtif/ambiance";
import { Play } from "@/components/univers/furtif/play";
import { Comptoir } from "@/components/univers/grand-comptoir/porte";
import { Hangar } from "@/components/univers/six-sur-le-terrain/porte";
import { AmbianceProvider as AmbianceEpreuves } from "@/components/univers/trois-epreuves/ambiance";
import { Play as PlayEpreuves } from "@/components/univers/trois-epreuves/play";
import { AmbianceProvider as SelectionAmbiance } from "@/components/univers/selection/ambiance";
import { Play as SelectionPlay } from "@/components/univers/selection/play";
import { Royaume } from "@/components/univers/royaume-des-regles/porte";
import { getU } from "@/i18n/univers-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { matchView } from "@/server/univers/service";

const PartieEtincelle = dynamic(() => import("@/components/univers/age-de-l-etincelle/partie"));
const PartieEcole = dynamic(() => import("@/components/univers/ecole-des-jeux/partie"));
export const viewport: Viewport = { themeColor: "#1d1420" };
export async function generateMetadata() { const { u } = await getU(); return { title: u.f.name }; }

/** Une partie. L'élève y joue ; l'enseignant qui l'a ouverte la regarde. */
export default async function Partie({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await requireUser({ roles: ["STUDENT", "TEACHER"] }), { locale } = await getU();
  // la partie d'un autre est traitée comme introuvable : on ne confirme pas qu'elle existe
  const v = await matchView(s.user.id, id, { lang: locale, open: true }).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  if (v!.universe === "ecole-des-jeux") return <PartieEcole initial={v!} teacher={!s.user.roles.includes("STUDENT")} />;
  if (v!.universe === "grand-comptoir") return <Comptoir key={id} initial={v!} />;
  if (v!.universe === "cent-cartes") return <Cartes key={id} initial={v!} />;
  if (v!.universe === "six-sur-le-terrain") return <Hangar key={id} initial={v!} />;
  if (v!.universe === "trois-epreuves") return <AmbianceEpreuves><div className="epreuves"><PlayEpreuves key={id} initial={v!} back={v!.me === null ? `/enseignant/parties/${id}` : "/univers/trois-epreuves"} /></div></AmbianceEpreuves>;
  if (v!.universe === "bureau-des-ombres") return <Bureau key={id} initial={v!} />;
  if (v!.universe === "cites-libres") return <Cites key={id} initial={v!} />;
  if (v!.universe === "domaine") return <PartieDomaine key={id} initial={v!} />;
  if (v!.universe === "atelier-d-or") return <Atelier key={id} initial={v!} />;
  // chaque univers a son propre écran de jeu
  if (v!.universe === "selection") return <SelectionAmbiance><div className="cratere"><SelectionPlay key={id} initial={v!} back={v!.me === null ? `/enseignant/parties/${id}` : "/univers/selection"} /></div></SelectionAmbiance>;
  if (v!.universe === "age-de-l-etincelle") return <PartieEtincelle initial={v!} />;
  if (v!.universe === "academie-des-sceaux") return <AcademieAmbiance><div className="sceaux"><AcademiePlay key={id} initial={v!} back={v!.me === null ? `/enseignant/parties/${id}` : "/univers/academie-des-sceaux"} /></div></AcademieAmbiance>;
  if (v!.universe === "royaume-des-regles") return <Royaume key={id} initial={v!} />;
  if (v!.universe === "grand-plateau") return <Plateau key={id} initial={v!} />;
  return <AmbianceProvider><div className="furtif">{<Play key={id} initial={v!} back={v!.me === null ? `/enseignant/parties/${id}` : "/univers/classe-furtive"} />}</div></AmbianceProvider>;
}
