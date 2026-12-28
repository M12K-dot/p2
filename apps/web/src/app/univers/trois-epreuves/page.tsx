import Link from "next/link";
import { notFound } from "next/navigation";
import { joinCodeAction, joinWaitingAction } from "@/app/actions/univers";
import { SoundSwitch } from "@/components/univers/trois-epreuves/ambiance";
import { Candidat, Ecaille, Lanterne, Lanternes, Maitre, image } from "@/components/univers/trois-epreuves/art";
import { Intro } from "@/components/univers/trois-epreuves/intro";
import { getE } from "@/i18n/trois-epreuves-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const HOME = "/univers/trois-epreuves";
/** Le sentier passe par le centre de chaque médaillon : en zigzag de haut en bas, ou en vague de gauche à droite. */
const haut = (n: number) => Array.from({ length: n }, (_, i) => [i % 2 ? 81 : 19, i * 100 + 50] as const).reduce((d, [x, y], i, all) => { const p = all[i - 1]; return p ? `${d}C${p[0]} ${p[1] + 58} ${x} ${y - 58} ${x} ${y}` : `M${x} ${y}`; }, "");
const large = (n: number) => Array.from({ length: n }, (_, i) => [i * 100 + 50, i % 2 ? 75 : 41] as const).reduce((d, [x, y], i, all) => { const p = all[i - 1]; return p ? `${d}C${p[0] + 50} ${p[1]} ${x - 50} ${y} ${x} ${y}` : `M${x} ${y}`; }, "");
const TRACE = { fill: "none", strokeLinecap: "round", vectorEffect: "non-scaling-stroke" } as const;
const Sentier = ({ d }: { d: string }) => <><path d={d} stroke="#1b2a2f" strokeWidth="11" {...TRACE} /><path d={d} stroke="#e8d6ab" strokeWidth="6.5" {...TRACE} /><path d={d} stroke="#8a5a34" strokeWidth="2.5" strokeDasharray="1 12" {...TRACE} /></>;

/** Le val : un sentier, trois tours, et une étape par mode. */
export default async function Val({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, t, portal } = await getE(), { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "trois-epreuves", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const lit = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100, tile = new Map(h.modes.map((m) => [m.code, m]));
  return (
    <main>
      <header className="relative isolate overflow-hidden border-b-4 border-encre">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image("val")} alt="" fetchPriority="high" className="absolute inset-0 -z-10 size-full object-cover object-[36%_40%] sm:object-[50%_40%]" />
        <div className="mx-auto max-w-5xl px-4 pt-3 pb-8">
          <div className="flex items-center gap-2"><Link href="/univers" className="galet nuit petit">{t.hub.back}</Link><span className="tablette ml-auto px-1"><SoundSwitch /></span></div>
          <h1 className="mt-10 max-w-[9ch] text-[clamp(3.4rem,17vw,8rem)] leading-[0.86] [text-shadow:0_0_1.2rem_#dfeadb,0_0_0.5rem_#dfeadb]">{t.name}</h1>
          <div className="mt-24 grid gap-x-8 gap-y-6 sm:mt-28 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="rouleau max-w-xl"><p className="pinceau text-3xl">{t.hub.hello(h.me.name)}</p><p className="mt-1 leading-snug">{t.tag} {t.hub.pick}</p></div>
            <Link href={`${HOME}/carnet`} className="tablette group flex items-end gap-3 py-2 pr-5 pl-2">
              <Candidat look={h.me.look} className="-mt-9 w-24 shrink-0 transition-transform group-hover:-translate-y-1" />
              <span className="min-w-40 flex-1 pb-1"><span className="pinceau block text-2xl">{t.ranks[h.rank]}</span><span className="mt-1.5 block h-3 overflow-hidden rounded-full border-2 border-encre bg-white"><span className="block h-full bg-[var(--kaki)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center font-bold underline decoration-2 underline-offset-4">{t.hub.file}<Lanterne on className="ml-3 w-5" /><span className="ml-1">{lit}</span></span></span>
            </Link>
          </div>
        </div>
      </header>

      {erreur ? <p role="alert" className="tablette mx-auto mt-5 w-[min(92%,36rem)] px-5 py-3 font-bold text-piment-700">{erreur.slice(0, 200)}</p> : null}
      {h.live.length || h.waiting.length ? (
        <section className="mx-auto grid max-w-5xl gap-x-8 gap-y-5 px-4 pt-6 sm:grid-cols-2">
          {h.live.length ? <div><h2 className="text-3xl">{t.hub.live}</h2><ul className="mt-2 space-y-2">{h.live.map((m) => <li key={m.id} className="tablette flex items-center gap-3 py-2 pr-2 pl-4 [--fond:#fffaf0]"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="galet petit">{t.hub.resume}</Link></li>)}</ul></div> : null}
          {h.waiting.length ? <div><h2 className="text-3xl">{t.hub.waiting}</h2><ul className="mt-2 space-y-2">{h.waiting.map((m) => <li key={m.id} className="tablette flex items-center gap-3 py-2 pr-2 pl-4 [--fond:#fffaf0]"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.hub.classMatch(m.className ?? "") : t.hub.levelMatch(m.players)}</span></span><form action={joinWaitingAction}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><input type="hidden" name="retour" value={HOME} /><button className="galet vert petit">{t.hub.join}</button></form></li>)}</ul></div> : null}
        </section>
      ) : null}

      <div className={erreur || h.live.length || h.waiting.length ? "mt-7" : "-mt-1"}>
        {t.acts.map((act, k) => {
          const list = act.modes.flatMap((c) => tile.get(c) ?? []); if (!list.length) return null;
          return (
            <section key={act.t} className="relative isolate overflow-hidden border-y-4 border-encre [&+section]:border-t-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image(`sentier-${k + 1}`)} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover" />
              <div className="mx-auto max-w-5xl px-4 pt-6 pb-10">
                <div className="flex items-end gap-1">
                  <Maitre i={k as 0 | 1 | 2} className="w-28 shrink-0 sm:w-36" />
                  <div className="tablette mb-3 max-w-md flex-1 px-4 py-2.5"><p className="text-sm font-bold">{t.hub.act[k]}</p><h2 className="text-4xl sm:text-5xl">{act.t}</h2><p className="mt-1 leading-snug">« {act.x} »</p><p className="mt-0.5 text-sm">{t.masters[k]}</p></div>
                </div>
                <div className="relative mt-3">
                  <svg viewBox={`0 0 100 ${list.length * 100}`} preserveAspectRatio="none" className="absolute inset-0 -z-10 size-full lg:hidden" aria-hidden><Sentier d={haut(list.length)} /></svg>
                  <svg viewBox={`0 0 ${list.length * 100} 135`} className="absolute inset-x-0 top-0 -z-10 hidden w-full lg:block" aria-hidden><Sentier d={large(list.length)} /></svg>
                  <ul className="grid auto-rows-fr gap-y-3 lg:grid-flow-col lg:auto-cols-fr lg:auto-rows-auto lg:gap-y-0">
                    {list.map((m, i) => (
                      <li key={m.code} className={cn("flex items-center lg:block", i % 2 ? "lg:mt-[34%]" : "")}>
                        <Link href={`${HOME}/${m.code}`} className={cn("etape group grid w-full items-center gap-x-3 lg:block lg:text-center", i % 2 ? "grid-cols-[1fr_38%] [&>:first-child]:order-2" : "grid-cols-[38%_1fr]")}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <span className="medaillon mx-auto w-[92%] lg:w-[80%]"><img src={image(m.code)} alt="" loading="lazy" width={720} height={480} /></span>
                          <span className={cn("tablette relative block px-3 pt-1 pb-2 lg:mx-1.5 lg:-mt-6", i % 2 ? "max-lg:justify-self-end" : "max-lg:justify-self-start")}>
                            <span className="pinceau block text-[1.6rem] leading-none group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{m.name}</span><span className="mt-1 block text-sm leading-tight">{t.modes[m.code]?.short}</span>
                            <Lanternes n={m.stars} label={t.file.stars(m.stars)} size="w-5" className="mt-1.5 gap-0.5 lg:justify-center" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-x-8 gap-y-5 px-4 py-9">
        <form action={joinCodeAction} className="flex flex-wrap items-end gap-3"><input type="hidden" name="retour" value={HOME} />
          <label className="font-bold">{portal.code}<input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="ABC234" aria-label={portal.codeLabel} className="mt-1 block h-12 w-44 rounded-xl border-[2.5px] border-encre bg-white px-3 text-2xl uppercase placeholder:text-encre/45" /></label>
          <button className="galet nuit">{portal.join}</button></form>
        <div className="flex items-end gap-2"><Ecaille className="w-20" /><Intro first={h.points === 0 && !h.live.length} look={h.me.look} /></div>
      </section>
    </main>
  );
}
