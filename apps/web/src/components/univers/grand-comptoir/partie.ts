"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import { MOTS_SCENE } from "@p2/game/src/grand-comptoir/mots";
import type { ComptoirMode, SceneModel } from "@p2/game/src/grand-comptoir/planche";
import { answerAction, chooseAction, leaveMatchAction, signalAction, startMatchAction } from "@/app/actions/univers";
import { allFilled, answerOf, initialValues } from "@/components/learning/question-fields";
import { useLocale, useT } from "@/i18n/client";
import { useG } from "@/i18n/comptoir-client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { Review } from "@/server/learning/review";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { complet, neuf, touche, type Choix } from "./choix";
import { raconter } from "./recit";
import type { SceneRef } from "./stage";

export type Issue = { verdict: Verdict; solution: string[]; review: Review };
export type Avis = { ton: "attention" | "erreur"; texte: string } | null;
type Recu = { ok: true; view: MatchView } | { ok: false; error: string; reload?: boolean };
const racontee = (v: MatchView) => v.log.at(-1)?.turn ?? 0;

/**
 * Une partie vue du navigateur. Le serveur arbitre ; ici on relit, on choisit, on répond, puis on laisse la
 * scène raconter la manche avant de montrer la suivante. Trois horloges à ne pas confondre : la version reçue,
 * la manche racontée, et la question affichée (qui reste le temps de la correction).
 */
export function usePartie(depart: MatchView, retour: string) {
  const g = useG(), lang = useLocale(), reseau = useT().player, a = useAmbiance(), router = useRouter(), [envoi, go] = useTransition();
  const [v, setV] = useState(depart), [vue, setVue] = useState(() => racontee(depart)), [recit, setRecit] = useState(false), [lignes, setLignes] = useState<string[]>([]);
  const [choix, setChoix] = useState<Choix>(() => neuf(depart)), [question, setQuestion] = useState(depart.question), [valeurs, setValeurs] = useState(() => initialValues(depart.question)), [aides, setAides] = useState(0), [issue, setIssue] = useState<Issue | null>(null);
  const [avis, setAvis] = useState<Avis>(null), [coupe, setCoupe] = useState(false), [ouverture, setOuverture] = useState(depart.status === "PLAYING" && depart.turn === 1 && depart.step === "choose");
  const scene = useRef<SceneRef>(null), version = useRef(depart.version), relues = useRef(0), enRoute = useRef(false), etatAvant = useRef(depart.status), affichee = useRef(depart);

  const recois = useCallback((n: MatchView) => {
    if (n.version < version.current) return; // arrivée après une plus récente
    version.current = n.version;
    if (etatAvant.current === "LOBBY" && n.status === "PLAYING") setOuverture(true);
    etatAvant.current = n.status; setV(n); setCoupe(false);
  }, []);
  const moment = `${v.turn}/${v.step === "answer"}`;
  useEffect(() => { if (issue) return; setQuestion(v.question); setValeurs(initialValues(v.question)); setAides(0); setAvis(null); setChoix(neuf(v)); }, [moment, issue === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const model = useMemo((): SceneModel => ({
    mode: v.mode as ComptoirMode, world: v.world, me: v.me, can: v.step === "choose" && !recit, pick: v.step === "choose" ? choix : v.choice, picks: v.picks, words: MOTS_SCENE[lang],
    seats: v.seats.map((s) => ({ i: s.i, short: s.me ? g.salle.toi : s.short, look: s.look, me: s.me, team: s.team, ready: s.ready })), subjects: Object.fromEntries(Object.entries(v.subjects).map(([k, n]) => [k, shortSubject(k, n, lang)])),
  }), [v, choix, recit, lang, g]);
  const enRetard = racontee(v) > vue, garde = enRetard || recit;
  if (!garde) affichee.current = v; // l'en-tête ne devance pas le récit

  useEffect(() => {
    if (!enRetard || recit || issue || ouverture) return;
    const manches = v.log.filter((l) => l.turn > vue), dits = manches.flatMap((l) => raconter(v, l.events, g));
    setRecit(true); setLignes(dits.length ? dits : [g.jeu.calme]);
    const apres: SceneModel = { ...model, can: v.step === "choose", pick: v.step === "choose" ? neuf(v) : null };
    void (scene.current?.play(manches.at(-1)!.events, apres) ?? Promise.resolve()).finally(() => { setVue(racontee(v)); setRecit(false); });
  }, [enRetard, recit, issue, ouverture]); // eslint-disable-line react-hooks/exhaustive-deps

  // on relit souvent quand on attend, rarement quand on réfléchit, jamais quand on joue seul
  const guette = v.status === "LOBBY" || (v.status === "PLAYING" && ["wait", "out", "watch"].includes(v.step)), seul = v.status === "PLAYING" && v.access === "SOLO", finie = v.status === "FINISHED" || v.status === "CANCELLED";
  const relis = useCallback(async (tout = false) => {
    if (document.visibilityState !== "visible" || enRoute.current) return;
    try {
      const r = await fetch(`/api/parties/${v.id}${tout ? "" : `?v=${version.current}`}`, { cache: "no-store" });
      if (r.status === 401) { window.location.href = "/connexion"; return; }
      if (r.status !== 200) { setCoupe(r.status !== 204); return; }
      const n = (await r.json()) as MatchView;
      if (!enRoute.current) recois(n); // une réponse vient de partir : c'est son retour qui fait foi
    } catch { setCoupe(true); }
  }, [v.id, recois]);
  useEffect(() => {
    if (finie || (seul && !guette)) return;
    const t = setInterval(() => void relis(++relues.current % 3 === 0), guette ? 2500 : 6000), reveil = () => void relis(true);
    document.addEventListener("visibilitychange", reveil); window.addEventListener("online", reveil);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", reveil); window.removeEventListener("online", reveil); };
  }, [guette, seul, finie, relis]);

  const erreur = (texte: string) => setAvis({ ton: "erreur", texte });
  const fais = (f: () => Promise<Recu>) => go(async () => {
    setAvis(null);
    try { const r = await f(); if (r.ok) recois(r.view); else { erreur(r.error); if (r.reload) await relis(true); } } catch { erreur(reseau.networkError); }
  });
  const reponds = () => {
    if (!question || issue) return;
    if (!allFilled(question, valeurs)) { setAvis({ ton: "attention", texte: reseau.fillAll }); return; }
    setAvis(null); enRoute.current = true;
    go(async () => {
      try {
        const r = await answerAction({ id: v.id, turn: v.turn, answer: answerOf(question, valeurs), hintsUsed: aides });
        enRoute.current = false;
        if (!r.ok) { erreur(r.error); if (r.reload) await relis(true); return; }
        if ("unreadable" in r) { setAvis({ ton: "attention", texte: r.unreadable }); return; }
        a.play(r.verdict.score >= 0.6 ? "tampon" : "rate"); setIssue(r); if (r.view) recois(r.view);
      } catch { erreur(reseau.networkError); } finally { enRoute.current = false; }
    });
  };
  return {
    g, v, tete: garde ? affichee.current : v, model, garde, enRetard, recit, envoi, lignes, choix, question, valeurs, setValeurs, aides, issue, avis, coupe, ouverture, scene, moment, son: a.play, relis, reponds,
    aRepondre: !!question && (v.step === "answer" || !!issue) && !recit, close: v.status === "FINISHED" && !enRetard && !recit && !issue, pret: complet(v, choix),
    choisis: (c: Choix) => { a.play("touche"); setChoix(c); }, toucheScene: (c: unknown) => { a.play("touche"); setChoix((old) => touche(v, old, c)); }, aide: () => setAides((n) => n + 1), continuer: () => setIssue(null), ouvert: () => setOuverture(false),
    valide: () => fais(() => chooseAction(v.id, v.turn, choix)), /** Joue ce choix-là, sans attendre qu'il soit affiché. */ pars: (c: Choix) => { setChoix(c); fais(() => chooseAction(v.id, v.turn, c)); }, /** Une manche a déjà été racontée ici. */ raconte: vue > 0 && lignes.length > 0, lance: () => fais(() => startMatchAction(v.id)), signe: (k: number) => fais(() => signalAction(v.id, v.turn, k)),
    quitte: () => go(async () => { await leaveMatchAction(v.id).catch(() => null); router.push(retour); }),
  };
}
export type Partie = ReturnType<typeof usePartie>;
