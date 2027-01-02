"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import type { RegleModel } from "@p2/game/src/royaume-des-regles/types";
import { answerAction, chooseAction, leaveMatchAction, signalAction, startMatchAction, switchTeamAction } from "@/app/actions/univers";
import { allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { useLocale, useT } from "@/i18n/client";
import { useR } from "@/i18n/royaume-client";
import { useU } from "@/i18n/univers-client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { Review } from "@/server/learning/review";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { fresh, merge, type Draft } from "./choix";
import { motsDeScene } from "./mots";
import { narrate, sceneSeats } from "./recit";
import type { StageRef } from "./stage";

export type Outcome = { verdict: Verdict; solution: string[]; review: Review };
export type Notice = { tone: "attention" | "erreur"; text: string } | null;
const lastTurn = (v: MatchView) => v.log.at(-1)?.turn ?? 0;
type Seen = { ok: true; view: MatchView } | { ok: false; error: string; reload?: boolean };

/** La vie d'une partie côté navigateur : relire, choisir, répondre, puis laisser le plateau raconter. Le serveur arbitre tout. */
export function usePartie(initial: MatchView, back: string) {
  const r = useR(), f = useU().f, lang = useLocale(), tp = useT().player, a = useAmbiance(), router = useRouter(), [pending, go] = useTransition();
  const [v, setV] = useState(initial), [told, setTold] = useState(() => lastTurn(initial)), [busy, setBusy] = useState(false), [report, setReport] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft>(() => fresh(initial)), [question, setQuestion] = useState(initial.question), [values, setValues] = useState(() => initialValues(initial.question)), [hints, setHints] = useState(0), [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<Notice>(null), [lost, setLost] = useState(false), [counting, setCounting] = useState(initial.status === "PLAYING" && initial.turn === 1 && initial.step === "choose");
  const stage = useRef<StageRef>(null), ver = useRef(initial.version), polls = useRef(0), sending = useRef(false), was = useRef(initial.status), shown = useRef(initial);

  const accept = useCallback((n: MatchView) => {
    if (n.version < ver.current) return; // arrivée en retard
    ver.current = n.version;
    if (was.current === "LOBBY" && n.status === "PLAYING") setCounting(true);
    was.current = n.status; setV(n); setLost(false);
  }, []);
  // nouvelle manche ou nouvelle question : panneau propre, jamais pendant une correction
  const stamp = `${v.turn}/${v.step === "answer"}`;
  useEffect(() => { if (outcome) return; setQuestion(v.question); setValues(initialValues(v.question)); setHints(0); setNotice(null); setDraft((d) => fresh(v, d)); }, [stamp, outcome === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const words = useMemo(() => motsDeScene(r, f), [r, f]);
  const model = useMemo((): RegleModel => ({ mode: v.mode, world: v.world, seats: sceneSeats(v), me: v.me, can: v.step === "choose" && !busy, pick: v.step === "choose" ? draft : v.choice, picks: v.picks, subjects: Object.fromEntries(Object.entries(v.subjects).map(([k, n]) => [k, shortSubject(k, n, lang)])), words }), [v, draft, busy, words, lang]);
  const behind = lastTurn(v) > told, hold = behind || busy;
  // l'en-tête et le panneau ne devancent pas le récit ; en sortant du salon, il n'y a encore rien à retenir
  if (!hold || shown.current.status === "LOBBY") shown.current = v;
  const before = shown.current;

  useEffect(() => {
    if (!behind || busy || outcome || counting) return;
    // plusieurs manches peuvent arriver d'un coup : quand personne n'a de question, le serveur enchaîne
    const rounds = v.log.filter((l) => l.turn > told).map((l) => l.events), lines = narrate(v, rounds, r, f, before);
    setBusy(true); setReport(lines.length ? lines : [r.play.quiet]);
    const next: RegleModel = { ...model, can: v.step === "choose", pick: v.step === "choose" ? fresh(v, draft) : null };
    void (stage.current?.play(rounds, next) ?? Promise.resolve()).finally(() => { setTold(lastTurn(v)); setBusy(false); });
  }, [behind, busy, outcome, counting]); // eslint-disable-line react-hooks/exhaustive-deps

  // on relit souvent quand on attend, rarement quand on réfléchit, jamais quand on joue seul
  const watching = v.status === "LOBBY" || (v.status === "PLAYING" && (v.step === "wait" || v.step === "out" || v.step === "watch")), alone = v.status === "PLAYING" && v.access === "SOLO";
  const poll = useCallback(async (full = false) => {
    if (document.visibilityState !== "visible" || sending.current) return;
    try {
      const x = await fetch(`/api/parties/${v.id}${full ? "" : `?v=${ver.current}`}`, { cache: "no-store" });
      if (x.status === 401) { window.location.href = "/connexion"; return; }
      // une réponse vient de partir : c'est son retour qui fait foi, sinon la correction serait cachée
      if (x.status === 200) { const n = (await x.json()) as MatchView; if (!sending.current) accept(n); } else setLost(x.status !== 204);
    } catch { setLost(true); }
  }, [v.id, accept]);
  useEffect(() => {
    if (v.status === "FINISHED" || v.status === "CANCELLED" || (alone && !watching)) return;
    const id = setInterval(() => void poll(++polls.current % 3 === 0), watching ? 2500 : 6000), wake = () => void poll(true);
    document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [watching, alone, v.status, poll]);

  const run = (act: () => Promise<Seen>) => go(async () => {
    setNotice(null);
    try { const x = await act(); if (x.ok) accept(x.view); else { setNotice({ tone: "erreur", text: x.error }); if (x.reload) await poll(true); } } catch { setNotice({ tone: "erreur", text: tp.networkError }); }
  });
  const send = () => {
    if (!question || outcome) return;
    if (!allFilled(question, values)) { setNotice({ tone: "attention", text: tp.fillAll }); return; }
    setNotice(null); sending.current = true;
    go(async () => {
      try {
        const x = await answerAction({ id: v.id, turn: v.turn, answer: answerOf(question, values), hintsUsed: hints }); sending.current = false;
        if (!x.ok) { setNotice({ tone: "erreur", text: x.error }); if (x.reload) await poll(true); return; }
        if ("unreadable" in x) { setNotice({ tone: "attention", text: x.unreadable }); return; }
        a.play(x.verdict.score >= 0.6 ? "juste" : "faux"); setOutcome(x); if (x.view) accept(x.view);
      } catch { setNotice({ tone: "erreur", text: tp.networkError }); } finally { sending.current = false; }
    });
  };
  return {
    r, a, v, head: hold ? shown.current : v, model, hold, behind, busy, pending, report, draft, question, values, setValues, hints, outcome, notice, lost, counting, stage, stamp,
    asking: !!question && (v.step === "answer" || !!outcome) && !busy, done: v.status === "FINISHED" && !behind && !busy && !outcome,
    hint: () => setHints((h) => h + 1), set: (d: Draft) => { a.play("bois"); setDraft(d); }, touch: (c: unknown) => setDraft((d) => merge(v, d ?? fresh(v), c)), next: () => setOutcome(null), pose: setDraft, avertit: setNotice, counted: () => setCounting(false), poll, send,
    confirm: (d: Draft = draft) => run(() => chooseAction(v.id, v.turn, d)), start: () => run(() => startMatchAction(v.id)), swap: () => run(() => switchTeamAction(v.id)), signal: (k: number) => run(() => signalAction(v.id, v.turn, k)),
    leave: () => go(async () => { await leaveMatchAction(v.id).catch(() => null); router.push(back); }),
  };
}
export type Partie = ReturnType<typeof usePartie>;
