import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { system } from "@/server/db";
import { listSyllabi } from "@/server/content/programmes";
import { Alert, Card } from "@/components/ui/card";
import { DECISION_LABEL } from "@/components/content/status";
import { scopeText } from "@/components/content/syllabus-view";

export const metadata = { title: "Programmes à relire" };

const AVIS = {
  publie: "Merci, le programme est approuvé et publié : les élèves des classes concernées le voient désormais.",
  modifications: "Merci, le programme repasse en brouillon avec vos remarques. Il reviendra dans cette file une fois corrigé.",
} as const;

export default async function ProgrammesARelire({ searchParams }: { searchParams: Promise<{ avis?: string }> }) {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  const { avis } = await searchParams;
  const notice = avis === "publie" || avis === "modifications" ? AVIS[avis] : null;
  const rows = await listSyllabi(system("file des programmes : rôle REVIEWER vérifié"), { id: s.user.id, roles: s.user.roles });
  const groups = ["Francophone", "Anglophone"].map((p) => ({ p, rows: rows.filter((r) => r.programme === p) }));
  return (
    <div className="space-y-8">
      <div>
        <h1 className="souligne text-3xl font-extrabold">Programmes à relire</h1>
        <p className="mt-1 max-w-3xl text-encre-2">
          Un programme dit ce qui s'enseigne dans une classe, chapitre par chapitre. Vérifiez qu'il correspond au programme en vigueur
          et qu'il vise les bonnes classes et séries. Votre approbation le publie ; il n'est visible des élèves qu'après.
        </p>
      </div>
      {notice ? <Alert tone="succes">{notice}</Alert> : null}
      {rows.length === 0 ? <Card><p className="text-encre-3">Aucun programme n'attend de relecture.</p></Card> : groups.map((g) => g.rows.length ? (
        <section key={g.p} className="space-y-3">
          <h2 className="text-xl font-bold">{g.p} <span className="text-base font-normal text-encre-3">· {g.rows.length}</span></h2>
          {g.rows.map((r) => (
            <Card key={r.id}>
              <Link href={`/relecture/programmes/${r.id}`} className="text-lg font-bold hover:underline">{r.subject} · {r.levelLabel}</Link>
              <p className="text-sm text-encre-2">{scopeText(r.scopes)} · {r.chapters} chapitres, {r.items} éléments</p>
              {r.lastReview && !r.lastReview.current ? (
                <p className="text-xs text-encre-3">Corrigé depuis l'avis « {DECISION_LABEL[r.lastReview.decision]} » de {r.lastReview.reviewer}</p>
              ) : null}
            </Card>
          ))}
        </section>
      ) : null)}
    </div>
  );
}
