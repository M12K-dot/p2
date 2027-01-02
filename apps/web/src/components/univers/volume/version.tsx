"use client";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { useLocale } from "@/i18n/client";
import { versionJeu } from "@/i18n/version-jeu";
import { IMAGES, aLache, garde, gardeVersion, lache, lisImage, lisVersion, saitVolume, type ImageVoulue, type Version } from "./image";
import "./version.css";

export type { Version } from "./image";
const useMots = () => versionJeu[useLocale() === "en" ? "en" : "fr"];
const DIT = "p2-univers-3d-dit";
const premiereFois = () => { try { if (sessionStorage.getItem(DIT)) return false; sessionStorage.setItem(DIT, "1"); } catch { /* rien */ } return true; };

type Demande<P> = {
  /** Ce mode a sa 3D, son univers est ouvert en 3D, et la partie n'était pas finie en arrivant. */ possible: boolean;
  /** L'écran en volume, demandé au réseau seulement si l'élève joue en 3D. */ charge: () => Promise<ComponentType<P>>;
  /** Rien n'est en train d'être raconté ni envoyé : la version peut changer tout de suite. Sinon, elle change après. */ libre: boolean;
  /** Pendant l'attente des joueurs : charger la scène d'avance, pour que la première manche ne l'attende pas. */ avance?: (() => Promise<unknown>) | null;
};
export type VersionDuJeu<P> = {
  /** Ce mode propose les deux versions. */ possible: boolean; /** Cet appareil sait afficher la 3D. */ sait: boolean;
  /** La version à l'écran ; null : pas encore décidée, ou la 3D arrive. */ vue: Version | null; /** Une autre version est demandée, et vient : bientôt, ou le temps de charger. */ vient: "bientot" | "charge" | null;
  /** L'élève n'a encore jamais choisi sur cet appareil. */ demande: boolean; Ecran: ComponentType<P> | null; image: ImageVoulue; /** Une phrase à montrer : la 3D n'est pas possible ici, ou vient de lâcher. */ mot: string | null;
  choisir(x: Version): void; setImage(x: ImageVoulue): void; /** La 3D ne tient pas : la partie continue en Classique. */ repli(): void; tais(): void;
};
/**
 * La version d'une partie. Le serveur n'en sait rien : elle ne change ni les règles, ni les points, ni avec qui on joue.
 * Changer de version garde la partie, le choix en cours, la question et la réponse commencée, qui vivent dans la page.
 */
export function useVersion<P>({ possible, charge, libre, avance }: Demande<P>): VersionDuJeu<P> {
  const k = useMots(), [voulue, setVoulue] = useState<Version | null>(null), [vue, setVue] = useState<Version | null>(possible ? null : "classique"), [sait, setSait] = useState(true), [demande, setDemande] = useState(false), [image, mets] = useState<ImageVoulue>("auto"), [mot, setMot] = useState<string | null>(null), [Ecran, setEcran] = useState<ComponentType<P> | null>(null), va = useRef(charge), mots = useRef(k);
  useEffect(() => { va.current = charge; mots.current = k; });
  const repli = useCallback(() => { lache(); setVoulue("classique"); setVue("classique"); setMot(mots.current.repli); }, []);
  useEffect(() => {
    if (!possible) return; mets(lisImage()); const x = lisVersion();
    if (!saitVolume()) { setSait(false); setVoulue("classique"); if (premiereFois()) setMot(mots.current.sans); } else if (aLache()) setVoulue("classique"); else if (x) setVoulue(x); else setDemande(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!voulue || voulue === vue) return;
    if (voulue === "3d" && !Ecran) { let ici = true; va.current().then((E) => { if (ici) setEcran(() => E); }, (e) => { console.error(e); if (ici) repli(); }); return () => { ici = false; }; }
    if (vue === null || libre) setVue(voulue);
  }, [voulue, vue, libre, Ecran, repli]);
  const devant = useRef(false);
  useEffect(() => { if (vue === "3d" && avance && !devant.current) { devant.current = true; avance().catch(() => { devant.current = false; }); } });
  return {
    possible, sait, vue, vient: voulue && vue && voulue !== vue ? (voulue === "3d" && !Ecran ? "charge" : "bientot") : null, demande, Ecran, image, mot, repli, tais: () => setMot(null),
    choisir: (x) => { gardeVersion(x); setDemande(false); setMot(null); setVoulue(x); }, setImage: (x) => { garde(x); mets(x); },
  };
}

/** Le même réveil, à plat puis en volume : on voit ce qu'on choisit. */
function Reveil({ volume }: { volume?: boolean }) {
  return volume ? (
    <svg viewBox="0 0 120 92" aria-hidden><defs><radialGradient id="v3-a" cx=".36" cy=".3" r=".8"><stop offset="0" stopColor="#ffb38a" /><stop offset=".45" stopColor="#e4492c" /><stop offset="1" stopColor="#5c0f12" /></radialGradient><radialGradient id="v3-b" cx=".4" cy=".34" r=".8"><stop offset="0" stopColor="#fffdf0" /><stop offset=".7" stopColor="#f2dfae" /><stop offset="1" stopColor="#a8803c" /></radialGradient><radialGradient id="v3-c" cx=".34" cy=".26" r=".9"><stop offset="0" stopColor="#fff3b8" /><stop offset=".4" stopColor="#f5b82e" /><stop offset="1" stopColor="#6b3d08" /></radialGradient><radialGradient id="v3-d"><stop offset="0" stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient><radialGradient id="v3-e" cx=".3" cy=".1" r="1"><stop offset="0" stopColor="#5a3f78" /><stop offset="1" stopColor="#150d20" /></radialGradient></defs>
      <path d="M0 0H120V92H0Z" fill="url(#v3-e)" /><ellipse cx="68" cy="80" rx="42" ry="9" fill="url(#v3-d)" /><path d="M42 68 34 81M77 68 86 81" stroke="url(#v3-c)" strokeWidth="6" strokeLinecap="round" /><path d="M36 22A13 13 0 0 1 58 13L44 30Z" fill="url(#v3-c)" /><path d="M83 22A13 13 0 0 0 61 13L75 30Z" fill="url(#v3-c)" /><circle cx="60" cy="48" r="28" fill="url(#v3-a)" /><circle cx="60" cy="48" r="20.500" fill="url(#v3-b)" /><path d="M60 48V34M60 48 70 53" stroke="#3a1408" strokeWidth="3.400" strokeLinecap="round" /><ellipse cx="50" cy="35" rx="9" ry="5" fill="#fff" opacity=".55" transform="rotate(-38 50 35)" /></svg>
  ) : (
    <svg viewBox="0 0 120 92" aria-hidden><path d="M0 0H120V92H0Z" fill="#8fd3c1" /><path d="M0 74H120V92H0Z" fill="#f6e3b4" /><g stroke="#1d1420" strokeWidth="3.500" strokeLinejoin="round" strokeLinecap="round"><path d="M42 68 35 81M78 68 85 81" strokeWidth="6" /><path d="M36 22A13 13 0 0 1 58 13L44 30Z" fill="#ffc61a" /><path d="M84 22A13 13 0 0 0 62 13L76 30Z" fill="#ffc61a" /><circle cx="60" cy="48" r="28" fill="#e4361f" /><circle cx="60" cy="48" r="19.500" fill="#fff8e8" /><path d="M60 48V35M60 48 69 53" fill="none" /></g></svg>
  );
}
/** La première fois : deux grandes images, un choix, et la partie commence. Rien à valider. */
export function ChoixVersion({ choisir }: { choisir: (x: Version) => void }) {
  const k = useMots(), d = useRef<HTMLDialogElement>(null);
  useEffect(() => { const x = d.current; if (x && !x.open) x.showModal(); }, []);
  return (
    <dialog ref={d} className="version-choix" aria-labelledby="version-titre" onCancel={(e) => e.preventDefault()}>
      <h2 id="version-titre">{k.titre}</h2>
      <div className="version-cartes">
        {(["3d", "classique"] as const).map((x) => <button key={x} type="button" data-version={x} autoFocus={x === "3d"} onClick={() => choisir(x)}><Reveil volume={x === "3d"} /><b>{x === "3d" ? k.d3 : k.classique}</b><span>{x === "3d" ? k.d3Mot : k.classiqueMot}</span></button>)}
      </div>
      <p>{k.ensemble}</p>
    </dialog>
  );
}
/** Les deux versions côte à côte, celle qu'on a est pleine. */
export function ReglageVersion({ valeur, sait, vient, choisir, legende = true }: { valeur: Version | null; sait: boolean; vient?: "bientot" | "charge" | null; choisir: (x: Version) => void; legende?: boolean }) {
  const k = useMots();
  return (
    <div className="version-reglage" role="group" aria-label={k.legende}>
      {legende ? <span className="version-legende">{k.legende}</span> : null}
      <span className="version-deux">{(["3d", "classique"] as const).map((x) => <button key={x} type="button" data-version={x} aria-pressed={valeur === x} disabled={x === "3d" && !sait} onClick={() => choisir(x)}>{x === "3d" ? k.d3 : k.classique}</button>)}</span>
      {!sait ? <small>{k.sans}</small> : vient ? <small role="status">{k[vient]}</small> : null}
    </div>
  );
}
/** En pleine partie : un bouton, vers l'autre version. */
export function BoutonVersion<P>({ jeu, className }: { jeu: VersionDuJeu<P>; className?: string }) {
  const k = useMots(); if (!jeu.possible || !jeu.sait || !jeu.vue) return null; const vers: Version = jeu.vue === "3d" ? "classique" : "3d";
  return <button type="button" data-version={vers} className={`version-bouton ${className ?? ""}`} disabled={!!jeu.vient} aria-label={jeu.vient ? k[jeu.vient] : vers === "3d" ? k.vers3d : k.versClassique} title={jeu.vient ? k[jeu.vient] : undefined} onClick={() => jeu.choisir(vers)}>{jeu.vient ? "…" : vers === "3d" ? k.d3 : k.classique}</button>;
}
/** Dans la fenêtre « Quitter » : la version, et la finesse de la 3D. */
export function ReglagesJeu<P>({ jeu, fait }: { jeu: VersionDuJeu<P>; fait?: () => void }) {
  const k = useMots(); if (!jeu.possible) return null;
  return (
    <div className="version-reglages">
      <ReglageVersion valeur={jeu.vue} sait={jeu.sait} vient={jeu.vient} choisir={(x) => { jeu.choisir(x); fait?.(); }} />
      {jeu.vue === "3d" ? <label className="version-image">{k.image}<select value={jeu.image} onChange={(e) => { jeu.setImage(e.target.value as ImageVoulue); fait?.(); }}>{IMAGES.map((x) => <option key={x} value={x}>{k.niveaux[x]}</option>)}</select></label> : null}
    </div>
  );
}
/** Avant une partie, sur la page d'un univers ou d'un jeu : le choix gardé sur cet appareil. */
export function VersionAvant() {
  const [x, setX] = useState<Version | null>(null), [sait, setSait] = useState(true);
  useEffect(() => { const s = saitVolume(); setSait(s); setX(s ? lisVersion() : "classique"); }, []);
  return <ReglageVersion valeur={x} sait={sait} choisir={(y) => { gardeVersion(y); setX(y); }} />;
}
