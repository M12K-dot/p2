import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelPartyAction, startPartyAction } from "@/app/actions/parties";
import { ActionForm } from "@/components/forms/action-form";
import { MathText } from "@/components/learning/math-text";
import { Card, Stat } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Refresh } from "@/components/univers/equipe/refresh";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { matchReport } from "@/server/univers/teacher";

export const metadata = { title: "Suivi d'une partie" };
export default async function SuiviPartie({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, s = await requireUser({ roles: ["TEACHER"] });
  const r = await matchReport({ id: s.user.id, roles: s.user.roles }, id).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const live = r.status === "LOBBY" || r.status === "PLAYING", asked = r.players.reduce((n, p) => n + p.answered, 0), right = r.players.reduce((n, p) => n + p.right, 0), hard = r.skills.filter((k) => k.right / k.asked < 0.6);
  return (
    <div className="space-y-7">
      {live ? <Refresh every={4000} /> : null}
      <div><Link href="/enseignant/parties" className="font-semibold text-ndop-700 underline">Parties de classe</Link><h1 className="souligne mt-2 text-3xl font-extrabold">{r.name}</h1><p className="mt-2 text-encre-2">{r.universe}, {r.className}{r.rival ? ` contre ${r.rival}` : ""}. {{ LOBBY: "Les élèves entrent.", PLAYING: `Manche ${r.turn} en cours.`, FINISHED: "Partie finie.", CANCELLED: "Partie arrêtée." }[r.status]}</p></div>
      {live && r.host ? (
        <Card className="flex flex-wrap items-end gap-x-8 gap-y-4">
          {r.code ? <div><p className="text-sm font-semibold text-encre-2">Code pour l'autre classe</p><p className="font-display text-4xl font-extrabold tracking-[0.12em]" data-code>{r.code}</p></div> : null}
          {r.status === "LOBBY" ? <><p className="max-w-sm text-encre-2">Vos élèves ouvrent « Univers », puis « {r.universe} » : la partie les attend. Quand tout le monde est là, lancez.</p><ActionForm action={startPartyAction} hidden={{ id }} submit="Lancer la partie" /></> : <Link href={`/univers/partie/${id}`} className={buttonClass("primaire", "lg")}>Regarder la partie</Link>}
          <ActionForm action={cancelPartyAction} hidden={{ id }} submit="Arrêter la partie" variant="contour" />
        </Card>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-3"><Stat label="Élèves" value={r.players.length} /><Stat label="Réponses données" value={asked} /><Stat label="Réponses justes" value={asked ? `${Math.round((right / asked) * 100)} %` : "–"} /></div>
      {hard.length ? <section><h2 className="mb-2 text-xl font-bold">À reprendre en classe</h2><p className="mb-2 text-encre-2">Notions réussies moins de six fois sur dix pendant cette partie.</p><ul className="border-t border-trait">{hard.map((k) => <li key={k.chapter + k.name} className="flex flex-wrap items-baseline gap-x-4 border-b border-trait py-2"><span className="min-w-56 flex-1"><MathText>{k.name}</MathText><span className="block text-sm text-encre-3">{k.subject}, {k.chapter}</span></span><span className="tabular-nums font-semibold text-piment-700">{k.right} juste{k.right > 1 ? "s" : ""} sur {k.asked}</span></li>)}</ul></section> : null}
      <section><h2 className="mb-2 text-xl font-bold">Élèves</h2>
        {r.players.length ? <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-left"><thead><tr className="border-b-2 border-encre text-sm"><th className="py-2 pr-3">Élève</th><th className="pr-3">Agent</th><th className="pr-3 text-right">Justes</th><th className="pr-3 text-right">Temps moyen</th><th className="text-right">Résultat</th></tr></thead>
          <tbody>{r.players.map((p) => <tr key={p.id} className="border-b border-trait"><td className="py-2 pr-3 font-semibold">{p.name && p.classId ? <Link href={`/enseignant/classe/${p.classId}/eleve/${p.studentId}`} className="hover:underline">{p.name}</Link> : "Autre classe"}</td><td className="pr-3">{p.fighter}</td><td className="pr-3 text-right tabular-nums">{p.name ? `${p.right} sur ${p.answered}` : "–"}</td><td className="pr-3 text-right tabular-nums">{p.seconds === null ? "–" : `${p.seconds} s`}</td><td className="text-right">{p.won === null ? "–" : `${p.won ? "Gagné" : "Perdu"}, ${p.rank}${p.rank === 1 ? "er" : "e"}`}</td></tr>)}</tbody></table></div> : <p className="text-encre-2">Personne n'est encore entré.</p>}
        <p className="mt-2 text-sm text-encre-3">Le résultat dépend aussi des coéquipiers et de la chance. Pour juger du travail d'un élève, regardez ses réponses justes.</p></section>
      {r.skills.length > hard.length ? <section><h2 className="mb-2 text-xl font-bold">Notions acquises</h2><ul className="border-t border-trait">{r.skills.filter((k) => !hard.includes(k)).map((k) => <li key={k.chapter + k.name} className="flex flex-wrap items-baseline gap-x-4 border-b border-trait py-2"><span className="min-w-56 flex-1"><MathText>{k.name}</MathText><span className="block text-sm text-encre-3">{k.subject}, {k.chapter}</span></span><span className="tabular-nums font-semibold text-kola-700">{k.right} juste{k.right > 1 ? "s" : ""} sur {k.asked}</span></li>)}</ul></section> : null}
    </div>
  );
}
