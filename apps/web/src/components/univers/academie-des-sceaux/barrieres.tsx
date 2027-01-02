"use client";
import { useState, type ReactNode } from "react";
import { sceaux } from "@p2/pedagogy/client";
import { useA } from "@/i18n/univers-academie-client";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { LUMIERE, T } from "./art";
import { Detail, Grains, Lignes, cadreIcone, type Draft, type Opt } from "./lignes";
import { alerte } from "./narration";

/** Un tracé par action, lisible à quarante pixels. */
export const ACTE: Record<string, string> = {
  mission: "M28 14H72V88L50 74 28 88ZM40 34H60M40 48H60", duel: "M18 18 78 78M82 18 22 78M66 82 82 66M18 66 34 82", equipe: "M50 14V60M36 46 50 60 64 46M18 40 40 78M82 40 60 78M30 86H70", territoire: "M30 90V14M30 18H78L66 34 78 50H30", defense: "M50 10 84 22C84 56 74 78 50 90 26 78 16 56 16 22Z",
  capture: "M50 8 74 38 58 90 34 74 26 38ZM26 38H74M50 8 46 38 58 90", mosaique: "M14 14H44V44H14ZM56 14H86V44H56ZM14 56H44V86H14ZM71 54 88 71 71 88 54 71Z", survie: "M22 10H78M22 90H78M28 10C28 40 46 42 46 50S28 60 28 90M72 10C72 40 54 42 54 50S72 60 72 90", embuscade: "M12 60C20 30 80 30 88 60M12 60 26 74 38 58 50 76 62 58 74 74 88 60", conditions: "M50 12V88M20 28H80M20 28 8 58H32ZM80 28 68 58H92ZM34 88H66", aller: "M16 88V46C16 6 84 6 84 46V88M34 58H66M54 44 68 58 54 72",
};
type W = sceaux.BarrieresView;
type D = { act?: string; on?: number; to?: number; handicap?: string; pol?: { k: string; on?: number }; loi?: { code: sceaux.loi.Loi; v: Record<string, unknown> }; don?: { to: number; n: number } };
const ICONE: Record<string, string> = { mission: LUMIERE[3]!, duel: T.corail, equipe: T.corail, territoire: T.citron, defense: LUMIERE[0]!, capture: "#ffe27a", mosaique: LUMIERE[4]!, survie: T.aube, embuscade: "#ef7fb8", conditions: LUMIERE[2]!, aller: LUMIERE[0]! };
const Bloc = ({ title, children }: { title: string; children: ReactNode }) => <section><h2 className="mb-2 text-[1.15rem] !font-medium">{title}</h2>{children}</section>;

/** Le panneau de La Loi des Barrières : agir, s'accorder, légiférer. Une manche porte une action, et ce qui l'accompagne. */
export function Loi({ v, d: raw, set, touch, feuille = false }: { /** Par-dessus la carte en volume : les accords et les lois, l'action se choisit sur la carte. */ feuille?: boolean; v: MatchView; d: Draft; set: (d: Draft) => void; /** Change d'action en gardant l'accord et la loi. */ touch: (c: Record<string, unknown>) => void }) {
  const t = useA(), lang = useLocale(), l = t.loi, u = l.ui, [tab, setTab] = useState(feuille ? 1 : 0), w = v.world as W, me = w.moi, d = (raw ?? {}) as D;
  if (!me || v.me === null) return null;
  const z = w.zones[me.colonie]!, mine = w.joueurs[v.me]!, name = (i: number) => (i === v.me ? t.play.you : v.seats[i]!.short), nom = (i: number) => l.colonies[w.zones[i]!.code]!, brief = (c: string) => shortSubject(c, v.subjects[c] ?? c, lang);
  const others = v.seats.filter((s) => !s.me).map((s) => s.i), ally = (i: number) => mine.alliance !== null && w.joueurs[i]!.alliance === mine.alliance, near = others.filter((i) => w.joueurs[i]!.colonie === me.colonie), foes = near.filter((i) => !ally(i) || (d.pol?.k === "rompre")), mates = others.filter(ally), helpers = mates.filter((i) => near.includes(i));
  const worth = (i: number) => { const x = w.joueurs[i]!.valeur; return x === null ? undefined : u.worth(x); }, offers = w.offres.filter((o) => o.a === v.me && !ally(o.de)), sent = w.offres.filter((o) => o.de === v.me).map((o) => o.a);
  const side = (c: Partial<D>) => { const n: Record<string, unknown> = { ...raw, ...c }; for (const k of ["pol", "loi", "don"]) if (n[k] === undefined) delete n[k]; set(n); };
  const local = (["mission", "territoire", "defense", "capture", "mosaique", "survie", "conditions", "embuscade"] as const).filter((k) => (k === "mission" || w.ouverts.includes(k)) && (k !== "capture" || (z.relique && !me.relique)));
  const team = d.act === "equipe", canTeam = helpers.length > 0 && w.ouverts.includes("equipe") && d.pol?.k !== "rompre";
  const act = d.act ? l.actes[d.act] : null, where = [v.subjects[z.subject] ?? z.subject, z.topic].filter(Boolean).join(", "), about = d.act === "aller" && d.to !== undefined ? l.colonies[w.zones[d.to]!.code]![2] : undefined;
  const holder = z.tenue ? (z.tenue.joueur === v.me || (z.tenue.alliance !== null && z.tenue.alliance === mine.alliance) ? u.mine : z.tenue.joueur !== null ? u.held(name(z.tenue.joueur)) : u.heldBy) : null;
  const news = [w.evenement ? alerte(t, w.evenement.k, nom(w.evenement.colonie)[1]) : null, w.annonce ? u.next(alerte(t, w.annonce.k, nom(w.annonce.colonie)[1])) : null].filter((x): x is string => !!x);

  return (
    <>
      <div className="grid gap-x-6 gap-y-1.5 text-sm leading-snug sm:grid-cols-2">
        <p><b className="text-base">{l.profils[me.profil]![0]}</b><span className="doux block">{l.profils[me.profil]![1]}</span></p>
        <p><b className="text-base">{u.secret}{t.colon}{l.objectifs[me.objectif]![0].toLowerCase()}</b> <span className={me.fait >= me.cible ? "text-[var(--citron)]" : "text-[var(--aube)]"}>{me.fait >= me.cible ? u.done : `${me.fait}/${me.cible}`}</span><span className="doux block">{l.objectifs[me.objectif]![1]}</span></p>
        {news.map((x) => <p key={x} className="rounded-2xl bg-[rgb(246_201_160/0.14)] px-3.5 py-2 text-[var(--aube)] sm:col-span-2">{x}</p>)}
      </div>
      <div role="tablist" className={cn("grid gap-1 rounded-full bg-[rgb(6_26_29/0.6)] p-1", feuille ? "grid-cols-2" : "grid-cols-3")}>{u.tabs.map((x, k) => feuille && !k ? null : <button key={x} type="button" role="tab" id={`loi-o${k}`} aria-controls="loi-p" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 rounded-full font-semibold", tab === k ? "bg-[var(--porcelaine)] text-[#10231c]" : "")}>{x}{k === 1 && offers.length ? <span className="ml-1.5 rounded-full bg-[var(--corail)] px-2 py-0.5 text-xs text-[#2b0f06]">{offers.length}</span> : k === 2 && w.lois.length ? <span className="ml-1.5 text-sm opacity-70">{w.lois.length}</span> : null}</button>)}</div>
      <div role="tabpanel" id="loi-p" aria-labelledby={`loi-o${tab}`} className="flex flex-col gap-4">
        {tab === 0 ? (
          <>
            {act ? <Detail title={d.on !== undefined ? `${act[0]}${t.colon}${name(d.on)}` : d.to !== undefined ? nom(d.to)[1] : act[0]} sub={d.act === "aller" || d.act === "mosaique" ? about : where}>{d.act === "survie" && me.cagnotte ? `${u.purse(me.cagnotte)}. ` : ""}{act[1]}</Detail> : <Detail title={nom(me.colonie)[1]} sub={where}>{u.level[z.difficulte]}{holder ? `. ${holder}` : ""}</Detail>}
            <Lignes two set={(c) => touch(c!)} label={u.here} list={local.map((k): Opt => ({ key: k, label: l.actes[k]![0], icon: cadreIcone(ACTE[k]!, ICONE[k]!), c: ICONE[k], on: d.act === k, choice: { act: k, ...(k === "conditions" ? { handicap: d.handicap ?? "sans-indice" } : {}) } }))} />
            {d.act === "conditions" ? <Lignes set={(c) => touch(c!)} label={u.which} list={sceaux.loi.HANDICAPS.map((h) => ({ key: h, label: l.handicaps[h]![0], note: l.handicaps[h]![1], on: d.handicap === h, choice: { act: "conditions", handicap: h } }))} /> : null}
            {z.treve ? <p className="doux text-sm">{u.calm}</p> : foes.length ? <Grains label={u.foes} set={(c) => touch(c!)} list={foes.map((i) => ({ key: String(i), label: name(i), note: worth(i), on: (d.act === "duel" || team) && d.on === i, choice: { act: team && canTeam ? "equipe" : "duel", on: i } }))} /> : <p className="doux text-sm">{u.nobody}</p>}
            {canTeam && (d.act === "duel" || team) && d.on !== undefined ? <button type="button" className="grain self-start" aria-pressed={team} onClick={() => touch({ act: team ? "duel" : "equipe", on: d.on })}>{u.team}</button> : null}
            <Lignes set={(c) => touch(c!)} label={u.go} list={w.zones.flatMap((x, i): Opt[] => (i === me.colonie ? [] : [{ key: x.code, label: nom(i)[1], note: x.fermee ? u.closed : x.passage ? `${brief(x.subject)}, ${u.level[x.difficulte]!.toLowerCase()}. ${u.people(w.joueurs.filter((j) => j.colonie === i).length)}` : x.seuil > me.points ? u.need(x.seuil) : u.far, icon: cadreIcone(ACTE.aller!, ICONE.aller!), on: d.act === "aller" && d.to === i, choice: { act: "aller", to: i }, off: !x.passage, c: ICONE.aller }]))} />
          </>
        ) : tab === 1 ? (
          <>
            {offers.length ? <Lignes set={(c) => side(c as Partial<D>)} label={u.offers} list={offers.map((o) => { const on = d.pol?.k === "accepter" && d.pol.on === o.de; return { key: String(o.de), label: name(o.de), note: worth(o.de), on, choice: { pol: on ? undefined : { k: "accepter", on: o.de } }, tag: on ? u.accepted : u.accept }; })} /> : null}
            {mates.length ? <Bloc title={u.ally}><p className="leading-snug">{[...mates].map(name).join(", ")}</p><button type="button" className="grain mt-2" aria-pressed={d.pol?.k === "rompre"} onClick={() => side({ pol: d.pol?.k === "rompre" ? undefined : { k: "rompre" } })}>{u.break}</button><p className="doux mt-1.5 text-sm leading-snug">{u.breakHint(w.rupture)}</p></Bloc> : <p className="doux leading-snug">{u.noAlly}</p>}
            {mates.length + 1 >= w.membres ? <p className="doux text-sm">{u.full}</p> : <Grains label={u.invite} set={(c) => side(c as Partial<D>)} list={others.filter((i) => !ally(i) && !offers.some((o) => o.de === i) && (mine.alliance === null || w.joueurs[i]!.alliance === null)).sort((a, b) => Number(near.includes(b)) - Number(near.includes(a))).map((i) => { const on = d.pol?.k === "inviter" && d.pol.on === i, wait = sent.includes(i); return { key: String(i), label: name(i), note: wait ? u.waiting : worth(i), on, off: wait, choice: { pol: on ? undefined : { k: "inviter", on: i } } }; })} />}
            {me.don ? <Bloc title={u.give}>{me.dispo < 1 ? <p className="doux text-sm">{u.budget(me.dispo)}</p> : <><Grains label={u.to} set={(c) => side(c as Partial<D>)} list={others.map((i) => ({ key: String(i), label: name(i), on: d.don?.to === i, choice: { don: d.don?.to === i ? undefined : { to: i, n: d.don?.n ?? Math.min(me.don, me.dispo, 10) } } }))} />{d.don ? <div className="mt-2 flex flex-wrap gap-2">{[...new Set([5, 10, 20, me.don].map((n) => Math.min(n, me.don, me.dispo)))].map((n) => <button key={n} type="button" className="grain" aria-pressed={d.don!.n === n} onClick={() => side({ don: { to: d.don!.to, n } })}>{n}</button>)}</div> : null}</>}</Bloc> : null}
            <p className="doux text-sm">{u.free}</p>
          </>
        ) : <Lois w={w} d={d} side={side} name={name} nom={(i) => nom(i)[1]} moi={v.me} />}
      </div>
      {d.pol || d.loi || d.don ? <div><p className="doux mb-1.5 text-sm">{u.with}</p><ul className="flex flex-wrap gap-2">{([["pol", d.pol && (d.pol.k === "rompre" ? u.break : `${d.pol.k === "accepter" ? u.accept : u.invite}${t.colon}${name(d.pol.on!)}`)], ["loi", d.loi && l.lois[d.loi.code]![0]], ["don", d.don && `${u.give}${t.colon}${d.don.n}, ${name(d.don.to)}`]] as const).flatMap(([k, x]) => (x ? [<li key={k}><button type="button" className="grain" onClick={() => side({ [k]: undefined })}>{x} <span aria-hidden className="ml-1">×</span><span className="sr-only">, {u.remove}</span></button></li>] : []))}</ul>{d.act || feuille ? null : <p className="mt-2 text-sm leading-snug text-[var(--aube)]">{u.needAct}</p>}</div> : null}
    </>
  );
}

/** Les lois en vigueur, puis l'écritoire : un modèle, ses valeurs, son effet et ce qu'il entraîne. */
function Lois({ w, d, side, name, nom, moi }: { moi: number; w: W; d: D; side: (c: Partial<D>) => void; name: (i: number) => string; nom: (i: number) => string }) {
  const t = useA(), l = t.loi, u = l.ui, me = w.moi!, places = w.zones.map((_, i) => i), closed = sceaux.loi.AFFRONTEMENTS.filter((k) => !w.ouverts.includes(k)), now = d.loi;
  const say = (code: string, v: Record<string, unknown>) => [v.a !== undefined ? nom(v.a as number) : "", v.b !== undefined ? nom(v.b as number) : "", v.n !== undefined ? u.cost(v.n as number) : "", v.epreuve ? l.actes[v.epreuve as string]![0] : "", v.victoire ? l.victoires[v.victoire as string]![0] : ""].filter(Boolean).join(", ");
  const start = (code: sceaux.loi.Loi): Record<string, unknown> => { const far = places.find((i) => i !== me.colonie && !w.zones[i]!.passage) ?? places.find((i) => i !== me.colonie)!; return code === "transfert" ? { n: 20 } : code === "passage" ? { a: me.colonie, b: far } : code === "mission" || code === "treve" ? { a: me.colonie } : code === "seuil" ? { a: far, n: 40 } : code === "epreuves" ? { epreuve: closed[0] } : code === "victoire" ? { victoire: "territoires" } : {}; };
  const put = (x: Record<string, unknown>) => side({ loi: { code: now!.code, v: { ...now!.v, ...x } } }), grains = (label: string, key: string, list: (readonly [unknown, string])[]) => <Grains label={label} set={(c) => put(c as Record<string, unknown>)} list={list.map(([x, y]) => ({ key: String(x), label: y, on: now!.v[key] === x, choice: { [key]: x } }))} />;
  const zones = places.map((i) => [i, nom(i)] as const);
  return (
    <>
      <Bloc title={u.inForce}>{w.lois.length ? <ul className="space-y-2.5">{w.lois.map((x, i) => <li key={i} className="border-l-2 border-[var(--citron)] pl-3 leading-snug"><b>{l.lois[x.code]![0]}</b>{say(x.code, x.v as Record<string, unknown>) ? `${t.colon}${say(x.code, x.v as Record<string, unknown>)}` : ""}<span className="doux block text-sm">{l.lois[x.code]![1]} {u.by(x.par === moi ? u.you : name(x.par))}, {x.reste === null ? u.forever : u.left(x.reste)}.</span></li>)}</ul> : <p className="doux leading-snug">{u.noLaw}</p>}</Bloc>
      <Bloc title={u.write}>
        <p className="doux mb-2 text-sm">{u.budget(me.dispo)}</p>
        <Lignes set={(c) => side(c as Partial<D>)} list={sceaux.loi.LOIS.filter((k) => !now || now.code === k).map((k): Opt => ({ key: k, label: l.lois[k]![0], note: k === "epreuves" && !closed.length ? u.openAll : l.lois[k]![1], on: now?.code === k, off: me.dispo < me.prix[k] || (k === "epreuves" && !closed.length), tag: String(me.prix[k]), choice: { loi: now?.code === k ? undefined : { code: k, v: start(k) } } }))} />
        {now ? <button type="button" className="lien" onClick={() => side({ loi: undefined })}>{u.other}</button> : null}
        {now ? <div className="flex flex-col gap-3 rounded-3xl bg-[rgb(6_26_29/0.5)] px-4 py-4">
          <Detail title={l.lois[now.code]![0]} sub={say(now.code, now.v)}>{l.lois[now.code]![1]}</Detail><p className="text-sm leading-snug"><span className="doux">{u.then}{t.colon}</span>{l.lois[now.code]![2]}</p>
          {now.code === "passage" ? <>{grains(u.from, "a", zones)}{grains(u.and, "b", zones)}</> : ["mission", "treve", "seuil"].includes(now.code) ? grains(u.where, "a", zones) : null}
          {now.code === "transfert" ? grains(u.most, "n", [10, 20, 30, 50].map((n) => [n, String(n)] as const)) : now.code === "seuil" ? grains(u.entry, "n", [20, 40, 60, 80].map((n) => [n, String(n)] as const)) : null}
          {now.code === "epreuves" ? grains(u.clash, "epreuve", closed.map((k) => [k, l.actes[k]![0]] as const)) : now.code === "victoire" ? <Lignes label={u.how} set={(c) => put(c as Record<string, unknown>)} list={sceaux.loi.VICTOIRES.map((x) => ({ key: x, label: l.victoires[x]![0], note: l.victoires[x]![1], on: now.v.victoire === x, choice: { victoire: x } }))} /> : null}
        </div> : null}
      </Bloc>
    </>
  );
}
