import { STATUS_LABEL } from "@/components/content/status";
import { requireUser } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { Card, Stat } from "@/components/ui/card";

export const metadata = { title: "Administration" };

export default async function AdminAccueil() {
  const s = await requireUser({ roles: ["ADMIN"] });
  const [roles, schools, classes, chapters, plans] = await asUser(s.user.id, (tx) =>
    Promise.all([
      tx.userRole.groupBy({ by: ["roleId"], _count: { _all: true } }),
      tx.school.count(),
      tx.class.count({ where: { archivedAt: null } }),
      tx.chapter.groupBy({ by: ["status"], _count: { _all: true } }),
      tx.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { priceAmount: "asc" }, select: { id: true, name: true, priceAmount: true, currency: true, interval: true } }),
    ]),
  );
  const roleRows = await asUser(s.user.id, (tx) => tx.role.findMany({ select: { id: true, code: true } }));
  const count = (code: string) => roles.find((r) => r.roleId === roleRows.find((x) => x.code === code)?.id)?._count._all ?? 0;
  const money = (n: number, c: string) => new Intl.NumberFormat("fr-CM", { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);
  const interval: Record<string, string> = { MONTH: "mois", YEAR: "an" };

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-extrabold">Vue d'ensemble</h1>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Comptes">
        <Stat label="Élèves" value={count("STUDENT")} tone="soleil" />
        <Stat label="Parents" value={count("PARENT")} tone="kola" />
        <Stat label="Enseignants" value={count("TEACHER")} tone="ndop" />
        <Stat label="Établissements" value={schools} hint={classes > 1 ? `${classes} classes actives` : `${classes} classe active`} tone="laterite" />
      </section>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">Contenu pédagogique</h2>
          {chapters.length === 0 ? <p className="mt-2 text-encre-2">Aucun chapitre en base.</p> : (
            <ul className="mt-2 space-y-1">{chapters.map((c) => <li key={c.status}>{STATUS_LABEL[c.status]} : <strong>{c._count._all}</strong> chapitre(s)</li>)}</ul>
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Formules actives</h2>
          {plans.length === 0 ? <p className="mt-2 text-encre-2">Aucune formule active.</p> : (
            <ul className="mt-2 space-y-1">{plans.map((p) => <li key={p.id}>{p.name} : <strong>{money(p.priceAmount, p.currency)}</strong> / {interval[p.interval] ?? p.interval}</li>)}</ul>
          )}
        </Card>
      </div>
    </div>
  );
}
