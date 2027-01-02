"use client";
import { useState } from "react";
import { useG } from "@/i18n/comptoir-client";
import { cn } from "@/lib/cn";
import { Effigie } from "./art";
import { Aide, Bilan, Coupons, Question, Reglette } from "./coupons";
import type { GuichetProps } from "./guichet";
import { LETTRES, nombre } from "./recit";
import type { AllumettesView, BourseView, Clause, ContratView, CriseView, DoubleView, MillionView, NoirView, SolvableView } from "./vues";

const pose = (c: GuichetProps["c"], k: string): unknown => (c ? c[k] : undefined);
export function GuichetSuite(p: GuichetProps) {
  switch (p.v.mode) {
    case "le-jeu-des-allumettes": return <Allumettes {...p} />;
    case "le-marche-noir": return <Noir {...p} />;
    case "la-course-au-million": return <Million {...p} />;
    case "la-double-ou-rien": return <Double {...p} />;
    case "le-contrat-dangereux": return <Contrat {...p} />;
    case "la-crise-economique": return <Crise {...p} />;
    case "le-dernier-solvable": return <Solvable {...p} />;
    case "le-grand-jeu-financier": return <Bourse {...p} />;
    default: return null;
  }
}

function Allumettes({ v, c, set }: GuichetProps) {
  const t = useG().c, w = (v.world as AllumettesView).mienne; if (!w) return null; const plusieurs = w.rangs.length > 1;
  return (
    <div className="space-y-4">
      <Question>{t.allumettes}</Question>
      {w.rangs.map((r, i) => (r ? <div key={i}><p className="mb-1.5 font-bold">{plusieurs ? t.rangee(i + 1, r) : t.reste(r)}</p><Reglette nom={plusieurs ? t.rangee(i + 1, r) : t.allumettes} val={pose(c, "rang") === i ? (pose(c, "prend") as number) : undefined} set={(n) => set({ rang: i, prend: Number(n) })} valeurs={[1, 2, 3].map((n) => ({ v: n, t: n, off: n > r }))} /></div> : null))}
      {typeof pose(c, "rang") === "number" ? <Bilan>{t.apres(w.rangs[pose(c, "rang") as number]! - Number(pose(c, "prend")))}</Bilan> : null}
      <Aide>{t.astuce}</Aide>
    </div>
  );
}

function Noir({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as NoirView, plein = w.achats.length >= w.achatsMax, reste = w.billets.some((b) => b.su === null), de = c ? ("achete" in c ? 2 : "donne" in c ? 1 : 0) : undefined, [vu, setVu] = useState<number>(reste ? 0 : 1), onglet = de ?? vu, passe = (n: number) => { setVu(n); set(n === 1 ? { donne: Math.max(0, w.billets.findIndex((b) => b.su !== null)), prend: undefined } : null); };
  const mot = (b: NoirView["billets"][number]) => t.dit(LETTRES[b.a]!, LETTRES[b.b]!), su = (b: NoirView["billets"][number]) => (b.su === null ? t.inconnu : b.su ? t.vrai : t.faux), donne = pose(c, "donne") as number | undefined;
  return (
    <div className="space-y-4">
      <Reglette nom={t.verifier} val={onglet} set={(n) => passe(Number(n))} valeurs={[{ v: 0, t: t.verifier }, { v: 1, t: t.echanger }, { v: 2, t: t.acheter, off: plein }]} />
      <Aide>{t.achats(w.achats.length, w.achatsMax)}. {t.mensonge(w.faux)}</Aide>
      {onglet === 0 ? <><Question>{t.lequel}</Question>{reste ? null : <Bilan>{t.dejaVus}</Bilan>}<Coupons nom={t.verifier} set={set} liste={w.billets.map((b, i) => ({ cle: `${i}`, titre: mot(b), note: `${v.subjects[b.subject] ?? b.subject}, ${b.topic}`, droite: <span className="text-sm">{su(b)}</span>, on: pose(c, "verifie") === i, choix: { verifie: i }, off: b.su !== null }))} /></> : null}
      {onglet === 1 ? <><p className="font-bold">{t.donne}</p><Coupons nom={t.donne} set={set} liste={w.billets.map((b, i) => ({ cle: `${i}`, titre: mot(b), droite: <span className="text-sm">{su(b)}</span>, on: donne === i, choix: { donne: i, prend: pose(c, "prend") } }))} /><p className="font-bold">{t.prends}</p><Coupons nom={t.prends} cols={2} set={set} liste={w.table.map((b, i) => ({ cle: `${i}`, titre: t.parle(LETTRES[b.x]!, LETTRES[b.y]!), note: `${v.subjects[b.subject] ?? b.subject}, ${b.topic}`, on: pose(c, "prend") === i, choix: { donne: donne ?? 0, prend: i } }))} /></> : null}
      {onglet === 2 ? <><Question>{t.acheter}</Question><Coupons nom={t.acheter} cols={2} set={set} liste={[...LETTRES].map((x, i) => ({ cle: x, titre: t.caisse(x), note: w.achats.includes(i) ? t.prisN : undefined, on: pose(c, "achete") === i, choix: { achete: i }, off: w.achats.includes(i) }))} /></> : null}
    </div>
  );
}

function Million({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as MillionView, top = w.paliers.length - 1, note = (i: 0 | 1 | 2) => `${v.subjects[w.sujets[i]!.subject] ?? ""}, ${w.sujets[i]!.topic}. ${t.question(g.dur[w.dur[i]]!)}`;
  return (
    <div className="space-y-4">
      <Coupons nom={t.monte} set={set} liste={[{ cle: "1", titre: t.monte, note: note(0), droite: nombre(w.paliers[Math.min(top, w.ou + 1)]!), on: pose(c, "monte") === 1, choix: { monte: 1 }, off: w.ou + 1 > top }, { cle: "2", titre: t.monte2, note: note(1), droite: nombre(w.paliers[Math.min(top, w.ou + 2)]!), on: pose(c, "monte") === 2, choix: { monte: 2 }, off: w.ou + 2 > top }, { cle: "v", titre: t.verrou, note: `${t.verrouAide(nombre(w.paliers[w.ou]!))} ${note(2)}`, on: !!pose(c, "verrou"), choix: { verrou: true }, off: w.ou <= w.sur }]} />
      <Bilan>{w.ou > w.sur ? t.chute(nombre(w.paliers[w.sur]!)) : t.chuteRien}</Bilan>
    </div>
  );
}

function Double({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as DoubleView, garde = !!pose(c, "garde"), k = pose(c, "sujet") as number | undefined, apres = garde || !w.pile ? w.pose : w.pile * w.fois;
  return (
    <div className="space-y-4">
      <Question>{t.pile}</Question><Aide>{w.pile ? t.pileN(w.pile) : t.pileVide}</Aide>
      {w.pile ? <label className="coche"><input type="checkbox" checked={garde} onChange={(e) => set({ sujet: !e.target.checked && k !== undefined && w.main[k]!.pris ? undefined : k, garde: e.target.checked })} /><span className="trou" aria-hidden /><span><b>{t.garde}</b><span className="block text-sm">{t.gardeAide(w.pile)}</span></span></label> : null}
      <p className="font-bold">{t.sujet}</p>
      <Coupons nom={t.sujet} set={set} liste={w.main.map((x, i) => ({ cle: `${i}`, titre: v.subjects[x.subject] ?? x.subject, note: x.pris && !garde ? t.depense : x.topic, on: k === i, choix: { sujet: i, garde }, off: x.pris && !garde }))} />
      <Bilan>{t.objectif(apres)} {t.question(g.dur[garde ? w.dur[1] : w.dur[0]]!)}.</Bilan>
    </div>
  );
}

function Contrat({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as ContratView, k = pose(c, "contrat") as number | undefined, piege = pose(c, "piege") as number | null | undefined, dit = (x: Clause) => (t.clause[x.k] ?? "").replace(/\{(\w)\}/g, (_, q: string) => ({ a: `${x.n[0] ?? ""}`, b: `${x.n[1] ?? ""}`, c: `${x.n[2] ?? ""}`, d: `${x.dit}` })[q] ?? "");
  return (
    <div className="space-y-5">
      <Aide>{t.montrer} {t.amende(w.amende)}</Aide>
      {w.bureau.map((b, i) => (
        <section key={i} aria-label={t.contrats[i]} className={cn("border-[1.500px] border-[var(--encre)] bg-white p-3", k === i && "shadow-[inset_0_0_0_3px_var(--encre)]")}>
          <div className="flex items-baseline justify-between gap-3"><h3 className="text-xl">{t.contrats[i]}</h3><span className="chiffre">{t.vautSigne(b.vaut)}</span></div>
          <ul className="mt-2">{b.clauses.map((x, j) => { const on = k === i && piege === j; return <li key={j}><button type="button" aria-pressed={on} onClick={() => set({ contrat: i, piege: j })} className={cn("flex min-h-11 w-full items-center border-t border-[var(--color-trait)] px-2 py-2 text-left leading-snug", on && "bg-[#c92a14] font-bold text-white")}>{dit(x)}</button></li>; })}</ul>
          <button type="button" aria-pressed={k === i && piege === null} onClick={() => set({ contrat: i, piege: null })} className={cn("tampon petit mt-3", k === i && piege === null ? "dore" : "creux")}>{t.signer}</button>
        </section>
      ))}
      {w.hier.length ? <details><summary className="min-h-11 cursor-pointer py-2 font-bold">{t.relu}</summary>{w.hier.map((b, i) => <div key={i} className="mb-3"><p className="font-bold">{t.contrats[i]}</p><ul>{b.clauses.map((x, j) => <li key={j} className={cn("text-[0.95rem] leading-snug", b.piege === j && "font-bold text-[#a92210]")}>{dit(x)}{b.piege === j ? ` (${t.juste(nombre(x.juste))})` : ""}</li>)}</ul></div>)}</details> : null}
    </div>
  );
}

function Crise({ v, c, set }: GuichetProps) {
  const t = useG().c, w = v.world as CriseView, maj = (x: string) => `${x[0]!.toUpperCase()}${x.slice(1)}`;
  return (
    <div className="space-y-4">
      <Question>{t.pilier}</Question>
      <Coupons nom={t.pilier} set={set} liste={w.piliers.map((x, i) => ({ cle: `${i}`, titre: maj(t.piliers[i]!), note: `${v.subjects[x.subject] ?? x.subject}, ${x.topic}. ${x.vie <= x.coup ? t.danger : t.tient(x.vie, x.coup)}`, droite: `${x.vie}`, on: pose(c, "pilier") === i, choix: { pilier: i } }))} />
      <Coupons nom={t.abri} set={set} liste={[{ cle: "a", titre: t.abri, note: `${v.subjects[w.abriSujet.subject] ?? ""}, ${w.abriSujet.topic}. ${t.abriAide(w.abriPar)}`, droite: `+${w.abriPar}`, on: !!pose(c, "abri"), choix: { abri: true } }]} />
      <Bilan>{t.soutien(w.soutien, w.merite)}</Bilan>
    </div>
  );
}

function Solvable({ v, c, set }: GuichetProps) {
  const g = useG(), t = g.c, w = v.world as SolvableView, act = pose(c, "act"), sous = (i: number) => `${v.subjects[w.sujets[i]!.subject] ?? ""}, ${w.sujets[i]!.topic}`, dur = g.dur[Math.min(3, v.difficulty + 1)]!;
  if (w.dette) return <div className="space-y-4"><Question>{t.rachat}</Question><Aide>{sous(0)}</Aide><Bilan>{t.rachatAide(w.rachat, -w.reserve)}</Bilan></div>;
  return (
    <div className="space-y-4">
      <Question>{t.payer(w.facture)}</Question>
      <Coupons nom={t.payer(w.facture)} set={set} liste={[{ cle: "t", titre: t.tacheS, note: `${t.tacheSAide} ${sous(0)}.`, on: act === "tache", choix: { act: "tache" } }, { cle: "e", titre: t.effort, note: `${t.effortAide(w.surplus)} ${sous(1)}. ${t.question(dur)}.`, droite: `+${w.surplus}`, on: act === "effort", choix: { act: "effort" } }, ...(w.envoi ? [{ cle: "v", titre: t.envoi, note: `${t.envoiAide} ${sous(2)}. ${t.question(dur)}.`, on: act === "envoi", choix: { act: "envoi", a: undefined } }] : [])]} />
      {act === "envoi" ? <div><p className="mb-1.5 font-bold">{t.chez}</p><div role="group" aria-label={t.chez} className="flex flex-wrap gap-2">{v.seats.filter((s) => !s.me && !w.joueurs[s.i]?.dette).slice(0, 16).map((s) => <button key={s.i} type="button" aria-pressed={pose(c, "a") === s.i} onClick={() => set({ act: "envoi", a: s.i })} className={cn("w-20 border-[1.500px] border-[var(--encre)] p-1.5 text-center text-sm leading-tight font-bold", pose(c, "a") === s.i ? "bg-[var(--encre)] text-[var(--or)]" : "bg-white")}><Effigie look={s.look} className="mx-auto w-12" />{s.short}<span className="block text-xs font-normal">{t.enReserve(w.joueurs[s.i]!.reserve)}</span></button>)}</div></div> : null}
      <Aide>{t.facRate(w.facture)}</Aide>
    </div>
  );
}

function Bourse({ v, c, set }: GuichetProps) {
  const t = useG().c, w = v.world as BourseView, k = pose(c, "c") as number | undefined, ordre = (pose(c, "ordre") as string | undefined) ?? "travail", x = k === undefined ? null : w.maisons[k]!, max = !x ? 0 : ordre === "achat" ? Math.min(w.lot, Math.floor(w.caisse / x.cours)) : ordre === "vente" ? Math.min(w.lot, x.parts) : 0, n = Math.min(Number(pose(c, "n") ?? 1), Math.max(1, max));
  const note = (m: BourseView["maisons"][number]) => `${v.subjects[m.subject] ?? m.subject}, ${m.topic}${m.parts ? `. ${t.parts(m.parts)}` : ""}${m.nouvelle ? `. ${t.nouvelle(m.nouvelle)}` : ""}`;
  if (w.fonde) return <div className="space-y-4"><Question>{t.fonder}</Question><Aide>{t.fonderAide}</Aide><Coupons nom={t.fonder} set={set} liste={w.maisons.map((m, i) => ({ cle: `${i}`, titre: t.maisons[i]!, note: note(m), droite: m.cours, on: pose(c, "fonde") === i, choix: { fonde: i } }))} /></div>;
  const avec = (o: string, i: number | undefined, q: number) => (o === "travail" ? { ordre: o, c: i } : { ordre: o, c: i, n: q });
  return (
    <div className="space-y-4">
      <div><p className="mb-1.5 font-bold">{t.ordre}</p><Reglette nom={t.ordre} val={ordre} set={(o) => set(avec(String(o), k, 1))} valeurs={[{ v: "travail", t: t.travail }, { v: "achat", t: t.achat }, { v: "vente", t: t.vente }]} /></div>
      <Coupons nom={t.ordre} set={set} liste={w.maisons.map((m, i) => ({ cle: `${i}`, titre: t.maisons[i]!, note: note(m), droite: m.cours, on: k === i, choix: avec(ordre, i, 1), off: ordre === "achat" ? m.cours > w.caisse : ordre === "vente" ? !m.parts : false }))} />
      {x && ordre !== "travail" ? (max ? <div><p className="mb-1.5 font-bold">{t.combienParts}</p><Reglette nom={t.combienParts} val={n} set={(q) => set(avec(ordre, k, Number(q)))} valeurs={Array.from({ length: w.lot }, (_, i) => ({ v: i + 1, t: i + 1, off: i + 1 > max }))} /></div> : <Aide>{ordre === "achat" ? t.pasAssez : t.pasParts}</Aide>) : null}
      <Bilan>{x ? (ordre === "travail" ? t.travailAide(w.paie) : t.total(n * x.cours)) : t.dividende(w.avant)}</Bilan>
    </div>
  );
}
