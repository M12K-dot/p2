"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import type { AtelierModel } from "@p2/game/src/atelier-d-or/types";
import { answerAction, chooseAction, leaveMatchAction, signalAction, startMatchAction, switchTeamAction } from "@/app/actions/univers";
import { allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { useLocale, useT } from "@/i18n/client";
import { useA } from "@/i18n/atelier-client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { Review } from "@/server/learning/review";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { fresh, merge, outgoing, type Draft } from "./choix";
import { narrate, sceneSeats } from "./recit";
import type { StageRef } from "./stage";

export type Outcome = { verdict: Verdict; solution: string[]; review: Review };
export type Notice = { tone: "attention" | "erreur"; text: string } | null;
/** La manche et l'étape : un choix ne vaut que pour elles. */
const stampOf = (v: MatchView) => `${v.turn}/${v.step === "answer"}`;
const lastTurn = (v: MatchView) => v.log.at(-1)?.turn ?? 0;
type Seen = { ok: true; view: MatchView } | { ok: false; error: string; reload?: boolean };

/** La vie d'une partie côté navigateur : relire, choisir, répondre, puis laisser la scène raconter la manche. Le serveur arbitre tout. */
export function usePartie(initial: MatchView, back: string) {
  const t = useA(), lang = useLocale(), tp = useT().player, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [v, setV] = useState(initial), [told, setTold] = useState(() => lastTurn(initial)), [busy, setBusy] = useState(false), [report, setReport] = useState<string[]>([]);
  const [held, setHeld] = useState<{ stamp: string; d: Draft }>(() => ({ stamp: stampOf(initial), d: fresh(initial) })), [question, setQuestion] = useState(initial.question), [values, setValues] = useState(() => initialValues(initial.question)), [hints, setHints] = useState(0), [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<Notice>(null), [lost, setLost] = useState(false), [counting, setCounting] = useState(initial.status === "PLAYING" && initial.turn === 1 && initial.step === "choose");
  const stage = useRef<StageRef>(null), ver = useRef(initial.version), polls = useRef(0), sending = useRef(false), was = useRef(initial.status), shown = useRef(initial);

  const accept = useCallback((n: MatchView) => {
    if (n.version < ver.current) return; // arrivée en retard
    ver.current = n.version;
    if (was.current === "LOBBY" && n.status === "PLAYING") setCounting(true);
    was.current = n.status; setV(n); setLost(false);
  }, []);
  // nouvelle manche ou nouvelle question : choix propre, jamais pendant une correction
  const stamp = stampOf(v);
  // le choix suit la manche dès le premier rendu : un reste de la manche d'avant ne s'affiche jamais sur la nouvelle
  const draft = useMemo(() => (held.stamp === stamp ? held.d : fresh(v, held.d)), [held, stamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const setDraft = (d: Draft) => setHeld({ stamp, d });
  useEffect(() => { if (outcome) return; setQuestion(v.question); setValues(initialValues(v.question)); setHints(0); setNotice(null); }, [stamp, outcome === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const model = useMemo((): AtelierModel => ({ mode: v.mode, world: v.world, seats: sceneSeats(v), me: v.me, can: v.step === "choose" && !busy, pick: v.step === "choose" ? draft : (v.choice as Draft | null), subjects: Object.fromEntries(Object.entries(v.subjects).map(([k, n]) => [k, shortSubject(k, n, lang)])), mots: t.mots }), [v, draft, busy, t, lang]);
  const behind = lastTurn(v) > told, hold = behind || busy;
  if (!hold) shown.current = v; // l'en-tête et le panneau ne devancent pas le récit

  useEffect(() => {
    if (!behind || busy || outcome || counting) return;
    const rounds = v.log.filter((l) => l.turn > told), lines = rounds.flatMap((l) => narrate(v, l.events, t));
    setBusy(true); setReport(lines.length ? lines : [t.play.quiet]);
    const next: AtelierModel = { ...model, can: v.step === "choose", pick: v.step === "choose" ? fresh(v, draft) : null };
    void (stage.current?.play(rounds.at(-1)!.events, next) ?? Promise.resolve()).finally(() => { setTold(lastTurn(v)); setBusy(false); });
  }, [behind, busy, outcome, counting]); // eslint-disable-line react-hooks/exhaustive-deps

  // on relit souvent quand on attend, rarement quand on réfléchit, jamais quand on joue seul
  const watching = v.status === "LOBBY" || (v.status === "PLAYING" && (v.step === "wait" || v.step === "out" || v.step === "watch")), alone = v.status === "PLAYING" && v.access === "SOLO";
  const poll = useCallback(async (full = false) => {
    if (document.visibilityState !== "visible" || sending.current) return;
    try {
      const r = await fetch(`/api/parties/${v.id}${full ? "" : `?v=${ver.current}`}`, { cache: "no-store" });
      if (r.status === 401) { window.location.href = "/connexion"; return; }
      // une réponse vient de partir : c'est son retour qui fait foi, sinon la correction serait cachée
      if (r.status === 200) { const n = (await r.json()) as MatchView; if (!sending.current) accept(n); } else setLost(r.status !== 204);
    } catch { setLost(true); }
  }, [v.id, accept]);
  useEffect(() => {
    if (v.status === "FINISHED" || v.status === "CANCELLED" || (alone && !watching)) return;
    const id = setInterval(() => void poll(++polls.current % 3 === 0), watching ? 2500 : 6000), wake = () => void poll(true);
    document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [watching, alone, v.status, poll]);

  const run = (f: () => Promise<Seen>) => go(async () => {
    setNotice(null);
    try { const r = await f(); if (r.ok) accept(r.view); else { setNotice({ tone: "erreur", text: r.error }); if (r.reload) await poll(true); } } catch { setNotice({ tone: "erreur", text: tp.networkError }); }
  });
  const send = () => {
    if (!question || outcome) return;
    if (!allFilled(question, values)) { setNotice({ tone: "attention", text: tp.fillAll }); return; }
    setNotice(null); sending.current = true;
    go(async () => {
      try {
        const r = await answerAction({ id: v.id, turn: v.turn, answer: answerOf(question, values), hintsUsed: hints }); sending.current = false;
        if (!r.ok) { setNotice({ tone: "erreur", text: r.error }); if (r.reload) await poll(true); return; }
        if ("unreadable" in r) { setNotice({ tone: "attention", text: r.unreadable }); return; }
        a.play(r.verdict.score >= 0.6 ? "sonne" : "rate"); setOutcome(r); if (r.view) accept(r.view);
      } catch { setNotice({ tone: "erreur", text: tp.networkError }); } finally { sending.current = false; }
    });
  };
  return {
    t, a, v, head: hold ? shown.current : v, model, hold, behind, busy, pending, report, draft, question, values, setValues, hints, outcome, notice, lost, counting, stage, stamp,
    asking: !!question && (v.step === "answer" || !!outcome) && !busy, done: v.status === "FINISHED" && !behind && !busy && !outcome,
    hint: () => setHints((h) => h + 1), set: (d: Draft) => { a.play("pose"); setDraft(d); }, touch: (c: Draft) => setHeld((h) => ({ stamp, d: merge(v, h.stamp === stamp ? h.d : fresh(v, h.d), c) })), next: () => setOutcome(null), counted: () => setCounting(false), poll, send,
    confirm: () => run(() => chooseAction(v.id, v.turn, outgoing(v, draft))), start: () => run(() => startMatchAction(v.id)), swap: () => run(() => switchTeamAction(v.id)), signal: (k: number) => run(() => signalAction(v.id, v.turn, k)),
    leave: () => go(async () => { await leaveMatchAction(v.id).catch(() => null); router.push(back); }),
  };
}
export type Partie = ReturnType<typeof usePartie>;
