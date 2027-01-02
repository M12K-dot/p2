"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { Verdict } from "@p2/pedagogy";
import { complet as plein, envoi as reponse, neuve, passe, tireSeul, touche, vise, type Jeu, type Rep } from "@p2/game/src/cent-cartes/geste";
import { MOTS_SCENE } from "@p2/game/src/cent-cartes/mots";
import type { CarteMode, Geste, SceneModel } from "@p2/game/src/cent-cartes/trame";
import { answerAction, chooseAction, leaveMatchAction, revoirAction, signalAction, startMatchAction } from "@/app/actions/univers";
import { useC } from "@/i18n/cent-cartes-client";
import { useLocale, useT } from "@/i18n/client";
import { shortSubject } from "@/lib/matieres-courtes";
import type { Review } from "@/server/learning/review";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { complet, neuf, type Choix } from "./choix";
import { raconter } from "./recit";
import type { SceneRef } from "./stage";

/** Une réponse corrigée : la table telle qu'elle a été jouée, et ce qui était juste. */
export type Issue = { verdict: Verdict; justes: boolean[]; solution: string[]; review: Review; jeu: Jeu; rep: Rep };
export type Avis = { ton: "attention" | "erreur"; texte: string } | null;
type Recu = { ok: true; view: MatchView } | { ok: false; error: string; reload?: boolean };
const racontee = (v: MatchView) => v.log.at(-1)?.turn ?? 0, vide: Rep = { v: [], tenu: null };
const defiDe = (v: MatchView) => (v.step === "answer" ? v.defi ?? null : null), depart0 = (v: MatchView): Rep => { const d = defiDe(v); return d?.phase === "jeu" ? neuve(d) : vide; };

/**
 * Une partie vue du navigateur. Le serveur arbitre : il compte le temps du regard, cache les cartes, corrige. Ici
 * on relit, on choisit, on touche, puis on laisse la scène raconter la manche avant de montrer la suivante. Le
 * monde affiché ne change qu'une fois raconté : `cadre` est la dernière vue dont l'histoire est finie.
 */
export function usePartie(depart: MatchView, retour: string) {
  const g = useC(), lang = useLocale(), reseau = useT().player, a = useAmbiance(), router = useRouter(), [envoi, go] = useTransition();
  const [v, setV] = useState(depart), [vue, setVue] = useState(() => racontee(depart)), [recit, setRecit] = useState(false), [lignes, setLignes] = useState<string[]>([]);
  const [choix, setChoix] = useState<Choix>(() => neuf(depart)), [rep, setRep] = useState<Rep>(() => depart0(depart)), [issue, setIssue] = useState<Issue | null>(null);
  const [avis, setAvis] = useState<Avis>(null), [coupe, setCoupe] = useState(false), [ouverture, setOuverture] = useState(depart.status === "PLAYING" && depart.turn === 1 && depart.step === "choose");
  const scene = useRef<SceneRef>(null), version = useRef(depart.version), relues = useRef(0), enRoute = useRef(false), etatAvant = useRef(depart.status), affichee = useRef(depart), donnee = useRef("");

  const recois = useCallback((n: MatchView) => {
    if (n.version < version.current) return; // arrivée après une plus récente
    version.current = n.version;
    if (etatAvant.current === "LOBBY" && n.status === "PLAYING") setOuverture(true);
    etatAvant.current = n.status; setV(n); setCoupe(false);
  }, []);
  const defi = defiDe(v), jeu = defi?.phase === "jeu" ? defi : null, moment = `${v.turn}/${v.step === "answer"}`, pas = `${moment}/${defi?.phase ?? ""}/${defi?.revu ?? ""}`;
  useEffect(() => { if (issue) return; setAvis(null); setChoix(neuf(v)); }, [moment, issue === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!issue) setRep(depart0(v)); }, [pas, issue === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const enRetard = racontee(v) > vue, garde = enRetard || recit;
  if (!garde) affichee.current = v; // ni le plateau ni l'en-tête ne devancent le récit
  const t = garde ? affichee.current : v;
  const modele = useCallback((x: MatchView, can: boolean, pick: unknown): SceneModel => ({
    mode: x.mode as CarteMode, world: x.world, me: x.me, can, pick, picks: x.picks, words: MOTS_SCENE[lang], defi: null,
    seats: x.seats.map((s) => ({ i: s.i, short: s.short, look: s.look, me: s.me, team: s.team, ready: s.ready })), subjects: Object.fromEntries(Object.entries(x.subjects).map(([k, n]) => [k, shortSubject(k, n, lang)])),
  }), [lang]);
  const model = useMemo((): SceneModel => ({
    ...modele(t, t.step === "choose" && !garde && !issue, t.step === "choose" ? choix : t.choice),
    defi: issue ? { vue: issue.jeu, rep: issue.rep, fin: { justes: issue.justes, correction: issue.solution } } : defi && !garde ? { vue: defi, rep } : null,
  }), [t, choix, garde, issue, defi, rep, modele]);

  useEffect(() => {
    if (!enRetard || recit || issue || ouverture) return;
    const manches = v.log.filter((l) => l.turn > vue), dits = manches.flatMap((l) => raconter(v, l.events, g));
    setRecit(true); setLignes(dits.length ? dits : [g.jeu.calme]);
    void (scene.current?.play(manches.at(-1)!.events, modele(v, v.step === "choose", v.step === "choose" ? neuf(v) : null)) ?? Promise.resolve()).finally(() => { setVue(racontee(v)); setRecit(false); });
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
    const x = setInterval(() => void relis(++relues.current % 3 === 0), guette ? 2500 : 6000), reveil = () => void relis(true);
    document.addEventListener("visibilitychange", reveil); window.addEventListener("online", reveil);
    return () => { clearInterval(x); document.removeEventListener("visibilitychange", reveil); window.removeEventListener("online", reveil); };
  }, [guette, seul, finie, relis]);
  // le regard fini, le serveur cache les cartes et donne les lectures ; si le réseau manque, on redemande
  const reste = defi?.phase === "regard" ? defi.ms : null;
  useEffect(() => { if (reste === null) return; let x: ReturnType<typeof setTimeout>; const encore = () => { void relis(true); x = setTimeout(encore, 1500); }; x = setTimeout(encore, reste + 60); return () => clearTimeout(x); }, [reste, pas, relis]);

  const erreur = (texte: string) => setAvis({ ton: "erreur", texte });
  const fais = (f: () => Promise<Recu>) => go(async () => {
    setAvis(null);
    try { const r = await f(); if (r.ok) recois(r.view); else { erreur(r.error); if (r.reload) await relis(true); } } catch { erreur(reseau.networkError); }
  });
  const reponds = (r: Rep = rep) => {
    if (!jeu || issue || donnee.current === moment) return;
    donnee.current = moment; enRoute.current = true; setAvis(null);
    go(async () => {
      try {
        const x = await answerAction({ id: v.id, turn: v.turn, answer: reponse(jeu, r), hintsUsed: 0 }); enRoute.current = false;
        if (!x.ok) { donnee.current = ""; erreur(x.error); if (x.reload) await relis(true); return; }
        if ("unreadable" in x) { donnee.current = ""; setAvis({ ton: "attention", texte: x.unreadable }); return; }
        a.play(x.verdict.score >= 0.6 ? "juste" : "rate"); setIssue({ verdict: x.verdict, justes: (x.verdict as { justes?: boolean[] }).justes ?? [], solution: x.solution, review: x.review, jeu, rep: r }); if (x.view) recois(x.view);
      } catch { donnee.current = ""; erreur(reseau.networkError); } finally { enRoute.current = false; }
    });
  };
  const derniere = useRef(reponds); derniere.current = reponds;
  /** Un toucher, du doigt sur la scène ou du clavier dans la liste. Le dernier envoie la réponse quand la vitesse compte. */
  const geste = (x: Geste) => {
    if (!jeu || issue || donnee.current === moment) return;
    const n = "carte" in x ? touche(jeu, rep, x.carte) : "tete" in x ? vise(jeu, rep, x.tete) : passe(jeu, rep, x.passe); if (n === rep) return;
    setRep(n); if (tireSeul(jeu, !!v.calme) && plein(jeu, n)) setTimeout(() => derniere.current(n), 220);
  };
  // au signal, une carte qu'on ne touche pas passe d'elle-même ; en partie posée, elle attend
  const vif = useRef(geste); vif.current = geste; const cadence = jeu?.forme === "signal" && !v.calme && !issue && rep.v.length < jeu.table.length ? jeu.pas ?? 5000 : null;
  useEffect(() => { if (cadence === null) return; const x = setTimeout(() => vif.current({ passe: false }), cadence); return () => clearTimeout(x); }, [cadence, pas, rep.v.length]);

  return {
    g, lang, v, tete: t, model, garde, enRetard, recit, envoi, lignes, choix, defi, jeu, rep, issue, avis, coupe, ouverture, scene, moment, pas, cadence, son: a.play, relis, reponds: () => reponds(), geste,
    enDefi: !!(defi || issue) && !recit, close: v.status === "FINISHED" && !enRetard && !recit && !issue, pret: complet(v, choix), auto: !!jeu && tireSeul(jeu, !!v.calme),
    choisis: (c: Choix) => { a.play("touche"); setChoix(c); }, toucheScene: (c: unknown) => setChoix(c as Choix), efface: () => jeu && setRep(neuve(jeu)), continuer: () => { donnee.current = ""; setIssue(null); }, ouvert: () => setOuverture(false),
    valide: () => fais(() => chooseAction(v.id, v.turn, choix)), revois: () => fais(() => revoirAction(v.id, v.turn)), lance: () => fais(() => startMatchAction(v.id)), signe: (k: number) => fais(() => signalAction(v.id, v.turn, k)),
    quitte: () => go(async () => { await leaveMatchAction(v.id).catch(() => null); router.push(retour); }),
  };
}
export type Partie = ReturnType<typeof usePartie>;
