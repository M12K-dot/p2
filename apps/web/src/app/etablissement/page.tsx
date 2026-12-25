import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { managedSchools } from "@/server/accounts/schools";
import { Card } from "@/components/ui/card";

export const metadata = { title: "Établissement" };

export default async function Etablissements() {
  const s = await requireUser({ roles: ["SCHOOL_ADMIN"] });
  const list = await managedSchools(system("établissements dirigés : rôle vérifié, filtré sur l'acteur"), { id: s.user.id, roles: s.user.roles });
  if (list.length === 1) redirect(`/etablissement/${list[0]!.id}`);
  return (
    <div className="space-y-6">
      <h1 className="souligne text-3xl font-extrabold">Mes établissements</h1>
      {list.length === 0 ? <Card><p className="text-encre-2">Vous ne dirigez aucun établissement.</p></Card> : (
        <ul className="space-y-3">{list.map((x) => <li key={x.id}><Card><Link href={`/etablissement/${x.id}`} className="text-lg font-bold hover:underline">{x.name}</Link>{x.city ? <p className="text-sm text-encre-3">{x.city}</p> : null}</Card></li>)}</ul>
      )}
    </div>
  );
}
