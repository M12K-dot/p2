"use client";
import type { ChaineView, GrandeInventionView, RevolutionView } from "@p2/pedagogy/client";
import type { Objet as ObjetKey } from "@p2/game/src/age-de-l-etincelle/objets";
import { pieceAlone } from "@p2/game/src/age-de-l-etincelle/pieces";
import type { MatchView } from "@/server/univers/service";
import { Detail, Keys, type Draft, type Opt, type Tools } from "./choices-outils";
import { choicesCites } from "./choices-cites";
import { cap } from "./mots";
import { dec, type T } from "./narration";

const FOUND: ObjetKey[] = ["levier", "engrenage", "moulin", "vapeur", "herbe", "savon", "microscope", "remedes", "carnet", "presse", "telegraphe", "ampoule", "etincelite"], POST: ObjetKey[] = ["outils", "four", "moule", "engrenage", "loupe"];
/** Le panneau de choix des modes à partir du septième. */
export function choicesSuite({ v, d, set, t, brief, sub, tap }: { v: MatchView; d: Draft; set: (d: Draft) => void; t: T } & Tools) {
  switch (v.mode) {
    case "la-revolution-scientifique": {
      const w = v.world as RevolutionView, m = w.mine!, r = t.revo, at = typeof d?.vers === "number" ? d.vers : null, x = at === null ? null : w.nodes[at]!, any = m.known.some(Boolean);
      return <>{x && at !== null ? <Detail icon={FOUND[at]} title={r.seek(r.found[at]!)} sub={sub(x)}>{r.progress(dec(t, m.done[at]!), dec(t, x.need), x.worth)} {x.first === null ? r.free : r.firstBy(v.seats[x.first]!.name)} {at < 12 ? r.gift[Math.floor(at / 4)] : null}</Detail> : d?.enseigner ? <Detail icon="carnet" title={r.teach}>{r.teachHint}</Detail> : tap}
        <Keys label={t.play.list} set={set} list={[...m.open.map((i): Opt => ({ key: String(i), icon: FOUND[i], label: cap(r.found[i]!), note: [i < 12 ? r.branches[Math.floor(i / 4)] : "", brief(w.nodes[i]!.subject)].filter(Boolean).join(", "), on: at === i, choice: { vers: i } })), { key: "e", icon: "carnet", label: r.teach, note: any ? undefined : r.teachOff, on: !!d?.enseigner, choice: { enseigner: true }, off: !any }]} />
        <p className="text-sm leading-snug">{r.branches.map((b, i) => `${b}${t.colon}${w.minds[v.me!]!.count[i]}/4`).join(", ")}.</p></>;
    }
    case "la-grande-invention": {
      const w = v.world as GrandeInventionView, r = t.inv, mine = w.mine!, at = typeof d?.aider === "number" ? d.aider : null, name = (i: number) => r.pieces[w.pieces[i]!.key]!, art = (i: number) => pieceAlone(w.machine, w.pieces[i]!.key), state = (i: number) => [r.quality(dec(t, w.pieces[i]!.quality), dec(t, w.effort)), i === w.weak ? r.weakest : "", i === w.fragile ? r.wears : ""].filter(Boolean).join(", ");
      return <>{at !== null ? <Detail art={art(at)} title={r.help(name(at))} sub={sub(w.pieces[at]!)}>{r.helpHint}</Detail> : d?.facon ? <Detail art={art(mine)} title={r.craft} sub={sub(w.pieces[mine]!)}>{r.craftHint}</Detail> : d?.precision ? <Detail icon="loupe" title={r.fine} sub={sub(w.pieces[mine]!)}>{r.fineHint}</Detail> : tap}
        <p className="text-sm leading-snug"><b>{r.yours}{t.colon}{name(mine)}.</b> {r.plan(w.wait, dec(t, w.effort))}</p>
        <Keys label={t.play.list} set={set} list={[{ key: "f", art: art(mine), label: r.craft, note: `${brief(w.pieces[mine]!.subject)}, ${state(mine)}`, on: !!d?.facon, choice: { facon: true } }, { key: "p", icon: "loupe", label: r.fine, note: brief(w.pieces[mine]!.subject), on: !!d?.precision, choice: { precision: true } }, ...w.pieces.flatMap((p, i): Opt[] => (i === mine ? [] : [{ key: String(i), art: art(i), label: r.help(name(i)), note: `${brief(p.subject)}, ${state(i)}`, on: at === i, choice: { aider: i } }]))]} /></>;
    }
    case "la-chaine-de-production": {
      const w = v.world as ChaineView, r = t.line, at = typeof d?.poste === "number" ? d.poste : null, tune = typeof d?.regler === "number" ? d.regler : null, state = (k: number) => (w.stations[k]!.state < 0 ? r.jammed : `${w.stations[k]!.state > 0 ? `${r.tuned} ` : ""}${r.dirt(w.stations[k]!.left)}`), stock = (k: number) => (k ? r.waiting(dec(t, w.stations[k]!.stock!), r.goods[k - 1]!) : r.endless);
      return <>{at !== null ? <Detail icon={POST[at]} title={r.does[at]!} sub={sub(w.stations[at]!)}>{stock(at)}. {r.gives(dec(t, w.stations[at]!.rate))} {state(at)}</Detail> : tune !== null ? <Detail icon={POST[tune]} title={w.stations[tune]!.state < 0 ? r.fix(r.posts[tune]!) : r.tune(r.posts[tune]!)}>{w.stations[tune]!.state < 0 ? r.fixHint : r.tuneHint}</Detail> : tap}
        <Keys label={r.workTitle} set={set} list={w.stations.map((s, k): Opt => ({ key: String(k), icon: POST[k], label: r.does[k]!, note: s.idle ? r.idle : s.blocked ? r.blocked : `${brief(s.subject)}, ${stock(k)}`, on: at === k, choice: { poste: k }, off: s.idle || s.blocked }))} />
        <Keys label={r.tuneTitle} set={set} list={w.stations.flatMap((s, k): Opt[] => (s.state > 0 ? [] : [{ key: `r${k}`, icon: POST[k], label: cap(s.state < 0 ? r.fix(r.posts[k]!) : r.tune(r.posts[k]!)), on: tune === k, choice: { regler: k } }]))} /></>;
    }
    default: return choicesCites({ v, d, set, t, brief, sub, tap });
  }
}
