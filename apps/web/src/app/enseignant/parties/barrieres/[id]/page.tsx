import Link from "next/link";
import { notFound } from "next/navigation";
import { Bilan } from "@/components/univers/academie-des-sceaux/gestion/bilan";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { bilan } from "@/server/univers/barrieres/gestion";

export const metadata = { title: "Suivi d'une campagne" };
export default async function Suivi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, s = await requireUser({ roles: ["TEACHER"] }), b = await bilan({ id: s.user.id, roles: s.user.roles }, id).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  return <div><Link href="/enseignant/parties/barrieres" className="font-semibold text-ndop-700 underline">Grandes campagnes</Link><div className="mt-2"><Bilan b={b} /></div></div>;
}
