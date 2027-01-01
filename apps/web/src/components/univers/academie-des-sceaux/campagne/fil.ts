"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import { arreterAction, commencerAction, gesteAction, repondreAction } from "@/app/actions/barrieres";
import { allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { useLocale, useT } from "@/i18n/client";
import { useA } from "@/i18n/univers-academie-client";
import type { Review } from "@/server/learning/review";
import type { CampagneVue, FilVue } from "@/server/univers/barrieres/vue";
import { useAmbiance } from "../ambiance";
import type { StageRef } from "../stage";
import { evenements, modele, phrase, type Choix } from "./modele";

export type Outcome = { verdict: Verdict; solution: string[]; review: Review; suite: boolean };
/** Ce qu'une épreuve finie a changé, à raconter une fois. */
export type Bilan = { justes: number; sur: number; points: number; lignes: string[]; attente: string | null };
type Done = { ok: true; view: CampagneVue } | { ok: false; error: string; reload?: boolean };
const dernier = (v: CampagneVue) => v.fil[0]?.id ?? 0;

/** Le fil d'une campagne côté élève. Le serveur arbitre ; cette page demande, montre, et relit de temps en temps. */
export function useCampagne(initial: CampagneVue) {
  const t = useA(), lang = useLocale(), tp = useT().player, a = useAmbiance(), [pending, go] = useTransition(), [v, setV] = useState(initial), [pick, setPick] = useState<Choix>(null), [notice, setNotice] = useState(""), [lost, setLost] = useState(false);
  // l'épreuve affichée : elle reste jusqu'à ce que sa correction soit lue, même si le serveur est déjà à la suivante
  const [essai, setEssai] = useState(initial.essai), [values, setValues] = useState(() => initialValues(initial.essai?.question ?? null)), [hints, setHints] = useState(0), [outcome, setOutcome] = useState<Outcome | null>(null), [justes, setJustes] = useState<boolean[]>(initial.essai?.justes ?? []), [bilan, setBilan] = useState<Bilan | null>(null);
  const [montre, setMontre] = useState(initial), [busy, setBusy] = useState(false), stage = useRef<StageRef>(null), ver = useRef(initial.version), sending = useRef(false), depart = useRef({ points: initial.moi.points, fil: dernier(initial) });

  const accept = useCallback((n: CampagneVue) => { if (n.version < ver.current) return; ver.current = n.version; setV(n); setLost(false); }, []);
  const ouverte = essai !== null || outcome !== null;
  // la scène suit, sauf pendant une épreuve : ce qui s'est passé se raconte au retour
  useEffect(() => {
    if (ouverte || busy || montre === v) return; const frais = v.fil.filter((f) => f.id > dernier(montre)), ev = evenements(montre, frais); if (!ev.length || !stage.current) { setMontre(v); return; }
    setBusy(true); void stage.current.play(ev, modele(v, null, true, t, lang)).finally(() => { setMontre(v); setBusy(false); });
  }, [v, montre, ouverte, busy, t, lang]);
  const model = useMemo(() => modele(montre, pick, !busy && montre.moi.captif === null && montre.status === "OUVERTE", t, lang), [montre, pick, busy, t, lang]);

  const poll = useCallback(async (full = false) => {
    if (document.visibilityState !== "visible" || sending.current) return;
    try { const r = await fetch(`/api/barrieres/${v.id}${full ? "" : `?v=${ver.current}`}`, { cache: "no-store" }); if (r.status === 401) { window.location.href = "/connexion"; return; } if (r.status === 200) { const n = (await r.json()) as CampagneVue; if (!sending.current) accept(n); } else setLost(r.status !== 204); } catch { setLost(true); }
  }, [v.id, accept]);
  useEffect(() => {
    if (v.status !== "OUVERTE") return; let k = 0; const id = setInterval(() => void poll(++k % 6 === 0), 12_000), wake = () => void poll(true);
    document.addEventListener("visibilitychange", wake); window.addEventListener("online", wake); return () => { clearInterval(id); document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [v.status, poll]);

  const ouvrir = (n: CampagneVue) => { setEssai(n.essai); setValues(initialValues(n.essai?.question ?? null)); setHints(0); setOutcome(null); setNotice(""); setJustes(n.essai?.justes ?? []); };
  const run = (f: () => Promise<Done>, ok?: (n: CampagneVue) => void) => { sending.current = true; go(async () => { setNotice(""); try { const r = await f(); sending.current = false; if (r.ok) { accept(r.view); ok?.(r.view); } else { a.play("rate"); setNotice(r.error); if (r.reload) await poll(true); } } catch { setNotice(tp.networkError); } finally { sending.current = false; } }); };

  const commencer = (c: Record<string, unknown>) => { a.play("pose"); setBilan(null); depart.current = { points: v.moi.points, fil: dernier(v) }; run(() => commencerAction(v.id, c), (n) => { setPick(null); ouvrir(n); }); };
  const geste = (g: Record<string, unknown>, ok?: () => void) => { a.play("geste"); run(() => gesteAction(v.id, g), () => ok?.()); };
  const conclure = (n: CampagneVue, l: boolean[]) => { const e = essai!, frais: FilVue[] = n.fil.filter((f) => f.id > depart.current.fil && (f.s === n.moi.id || f.o === n.moi.id)), d = n.defis.find((x) => (x.cote ? x.contre : x.de) === n.moi.id && !x.ajouer && (e.sorte === "duel" || e.sorte === "equipe")); setBilan({ justes: l.filter(Boolean).length, sur: l.length, points: n.moi.points - depart.current.points, lignes: [...frais].reverse().map((f) => phrase(n, f, t)).filter(Boolean), attente: d?.id ?? null }); setEssai(null); setOutcome(null); };
  const submit = () => {
    if (!essai || outcome) return; if (!allFilled(essai.question, values)) { setNotice(tp.fillAll); return; } setNotice(""); sending.current = true;
    go(async () => {
      try {
        const r = await repondreAction({ id: v.id, essai: essai.id, rang: essai.rang, answer: answerOf(essai.question, values), hintsUsed: hints }); sending.current = false;
        if (!r.ok) { setNotice(r.error); if (r.reload) { await poll(true); } return; } if ("unreadable" in r) { setNotice(r.unreadable); return; }
        const ok = r.verdict.score >= 0.6; a.play(ok ? "lit" : "rate"); setJustes((l) => [...l, ok]); setOutcome(r); if (r.view) accept(r.view);
      } catch { setNotice(tp.networkError); } finally { sending.current = false; }
    });
  };
  /** Après la correction : la question suivante, ou le résultat. */
  const suite = () => { if (outcome?.suite && v.essai) ouvrir(v); else conclure(v, justes); };
  const arreter = () => { if (essai) run(() => arreterAction(v.id, essai.id), (n) => conclure(n, justes)); };
  return { v, montre, model, stage, busy, pick, setPick, pending, notice, setNotice, lost, essai, values, setValues, hints, hint: () => setHints((h) => h + 1), outcome, justes, bilan, fermer: () => setBilan(null), commencer, geste, submit, suite, arreter, poll };
}
export type Campagne = ReturnType<typeof useCampagne>;
