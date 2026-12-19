import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { parentRedeemAction } from "@/app/actions/accounts";
import { ActionForm } from "@/components/forms/action-form";
import { Alert, Badge, Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";

export const metadata = { title: "Mes enfants" };

export default async function ParentAccueil({ searchParams }: { searchParams: Promise<{ retire?: string }> }) {
  const s = await requireUser({ roles: ["PARENT"] });
  const { retire } = await searchParams;
  const links = await asUser(s.user.id, (tx) =>
    tx.parentStudentLink.findMany({
      where: { parentId: s.user.id, status: "ACTIVE" },
      orderBy: { linkedAt: "asc" },
      include: { student: { select: { userId: true, pseudonym: true, level: true, xpTotal: true, currentStreak: true, academicLevel: { select: { name: true } } } } },
    }),
  );
  const names = await asUser(s.user.id, (tx) => tx.userProfile.findMany({ where: { userId: { in: links.map((l) => l.studentId) } }, select: { userId: true, displayName: true } }));
  const nameOf = new Map(names.map((n) => [n.userId, n.displayName]));
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold">Bonjour {s.user.displayName}</h1>
        <p className="mt-1 text-encre-2">Retrouvez ici la progression de chacun de vos enfants.</p>
      </div>
      {retire ? <Alert tone="succes">L'association est retirée : vous ne voyez plus la progression de cet enfant.</Alert> : null}
      {links.length === 0 ? (
        <Card className="texture-craie">
          <h2 className="text-lg font-bold">Aucun enfant associé pour l'instant</h2>
          <p className="mt-1 text-encre-2">Demandez à votre enfant d'ouvrir « Ma famille » dans son espace et de créer un code, puis saisissez-le ci-dessous.</p>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {links.map((l) => (
            <li key={l.id}>
              <Card>
                <div className="flex items-start justify-between">
                  <div>
                    <Link href={`/parent/enfant/${l.studentId}`} className="text-lg font-bold hover:underline">{nameOf.get(l.studentId) ?? l.student.pseudonym}</Link>
                    <p className="text-sm text-encre-3">{l.student.academicLevel?.name ?? "Classe non renseignée"}</p>
                  </div>
                  <Badge tone="kola">Associé</Badge>
                </div>
                <p className="mt-3 text-sm text-encre-2">Niveau {l.student.level} · {l.student.xpTotal} XP · série de {l.student.currentStreak} j</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Card className="max-w-xl">
        <h2 className="mb-1 text-lg font-bold">Associer un enfant</h2>
        <p className="mb-3 text-sm text-encre-2">Le code est créé par votre enfant et ne sert qu'une fois. En l'associant, vous donnez votre accord parental à son inscription.</p>
        <ActionForm action={parentRedeemAction} submit="Associer">
          <Field label="Code donné par votre enfant" htmlFor="code">
            <Input id="code" name="code" required autoComplete="off" placeholder="ABCD-EFGH" className="font-mono uppercase tracking-widest" maxLength={12} />
          </Field>
        </ActionForm>
      </Card>
    </div>
  );
}
