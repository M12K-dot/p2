import { notFound } from "next/navigation";
import { Jeu } from "@/components/univers/academie-des-sceaux/campagne/jeu";
import { getA } from "@/i18n/univers-academie-server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { voir } from "@/server/univers/barrieres/vue";

export async function generateMetadata() { const { a } = await getA(); return { title: a.loi.campagne.titre }; }
/** Une campagne. Celle où l'on n'est pas inscrit est traitée comme introuvable : on ne confirme pas qu'elle existe. */
export default async function Campagne({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, s = await requireUser({ roles: ["STUDENT"] }), { locale } = await getA();
  const v = await voir(s.user.id, id, { lang: locale }).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return <Jeu key={id} initial={v!} />;
}
