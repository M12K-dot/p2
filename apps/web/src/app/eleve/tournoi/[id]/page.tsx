import { notFound } from "next/navigation";
import { z } from "zod";
import { Match } from "@/components/arena/match";
import { getT } from "@/i18n/server";
import { arenaView } from "@/server/arena/service";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { whenOf } from "@/lib/when";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.tournoi.title };
}

export default async function TournoiEnCours({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await requireUser({ roles: ["STUDENT"] }), { locale } = await getT();
  // le tournoi d'une autre classe est traité comme introuvable : on ne confirme pas qu'il existe
  const view = await arenaView(s.user.id, id, new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return <Match key={id} initial={view} when={view.until ? whenOf(view.until, locale) : null} />;
}
