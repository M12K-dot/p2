import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { listChapters } from "@/server/content/service";
import { listSyllabi } from "@/server/content/programmes";
import { Alert, Card } from "@/components/ui/card";
import { approvedCurrent, fmtDate } from "@/components/content/status";

export const metadata = { title: "Relecture" };

const AVIS = {
  approuve: "Merci, votre approbation est enregistrée. L'administration peut maintenant publier ce chapitre.",
  modifications: "Merci, le chapitre est renvoyé à son auteur avec vos remarques.",
} as const;

export default async function Relecture({ searchParams }: { searchParams: Promise<{ avis?: string }> }) {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  const { avis } = await searchParams;
  const notice = avis === "approuve" || avis === "modifications" ? AVIS[avis] : null;
  const actor = { id: s.user.id, roles: s.user.roles };
  const db = system("file de relecture : rôle REVIEWER vérifié");
  const [rows, programmes] = await Promise.all([listChapters(db, actor), listSyllabi(db, actor)]);
  const todo = rows.filter((c) => !approvedCurrent(c));
  const done = rows.filter(approvedCurrent);
  return (
    <div className="space-y-8">
      <div>
        <h1 className="souligne text-3xl font-extrabold">Chapitres à relire</h1>
        <p className="mt-1 max-w-3xl text-encre-2">
          Aucun chapitre n'est montré aux élèves sans votre approbation. Vérifiez l'exactitude, le niveau et la conformité au programme officiel ;
          les chapitres dont vous êtes l'auteur ne vous sont jamais proposés.
        </p>
      </div>
      {notice ? <Alert tone="succes">{notice}</Alert> : null}
      {programmes.length ? (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p><span className="font-bold">{programmes.length} programme{programmes.length > 1 ? "s" : ""}</span> attend{programmes.length > 1 ? "ent" : ""} aussi votre avis.</p>
          <Link href="/relecture/programmes" className="font-semibold text-ndop-700 hover:underline">Relire les programmes →</Link>
        </Card>
      ) : null}
      {todo.length === 0 ? <Card><p className="text-encre-3">Rien à relire pour l'instant.</p></Card> : (
        <div className="space-y-3">
          {todo.map((c) => (
            <Card key={c.id}>
              <Link href={`/relecture/${c.id}`} className="text-lg font-bold hover:underline">{c.title}</Link>
              <p className="text-sm text-encre-2">{c.programme} · {c.level} · {c.subject}{c.tracks.length ? ` · séries ${c.tracks.join(", ")}` : ""} · v{c.version}</p>
              <p className="text-xs text-encre-3">Soumis, dernière modification le {fmtDate.format(c.updatedAt)}</p>
            </Card>
          ))}
        </div>
      )}
      {done.length ? (
        <p className="text-sm text-encre-3">{done.length} chapitre{done.length > 1 ? "s" : ""} déjà approuvé{done.length > 1 ? "s" : ""}, en attente de publication par l'administration.</p>
      ) : null}
    </div>
  );
}
