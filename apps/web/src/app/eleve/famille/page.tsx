import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { familyForStudent } from "@/server/accounts/family";
import { studentParentCodeAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Alert, Card } from "@/components/ui/card";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  return { title: (await getT()).t.family.title };
}

export default async function MaFamille() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const { locale, t } = await getT();
  const f = t.family;
  const data = await familyForStudent(system("famille de l'élève : rôle STUDENT vérifié, filtré sur son identifiant"), { id: s.user.id, roles: s.user.roles });
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-CM" : "fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="souligne text-3xl font-extrabold">{f.title}</h1>
        <p className="mt-1 text-encre-2">{f.intro}</p>
      </div>
      <Card>
        <h2 className="mb-2 text-lg font-bold">{f.linked}</h2>
        {data.parents.length === 0 ? <p className="text-encre-2">{f.none}</p> : (
          <ul className="divide-y divide-trait">
            {data.parents.map((p, i) => <li key={i} className="py-2"><span className="font-semibold">{p.name}</span>{p.since ? <span className="text-sm text-encre-3"> · {f.since(fmt.format(p.since))}</span> : null}</li>)}
          </ul>
        )}
      </Card>
      <Card className="space-y-3">
        {data.pendingCodeExpiresAt ? <Alert tone="info">{f.pending(fmt.format(data.pendingCodeExpiresAt))}</Alert> : null}
        {data.canAdd ? <ActionForm action={studentParentCodeAction} submit={f.create} /> : <p className="text-encre-2">{f.full}</p>}
        <p className="text-sm text-encre-3">{f.consent}</p>
      </Card>
    </div>
  );
}
