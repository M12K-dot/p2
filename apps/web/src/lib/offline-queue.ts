"use client";
/**
 * Réponses gardées sur l'appareil quand le réseau manque (ADR-6).
 * Rien n'est corrigé ici : chaque réponse est envoyée au serveur au retour du
 * réseau, avec son jeton d'exercice signé, et corrigée là-bas. Le jeton ne sert
 * qu'une fois : un double envoi est refusé par le serveur, jamais compté deux fois.
 * Une file par compte : sur un téléphone partagé, un autre élève ne l'envoie pas.
 */
export type QueuedAnswer = {
  token: string; chapter: string; lesson: string; answer: unknown; hintsUsed: number; durationMs: number; savedAt: number;
};

const key = (userId: string) => `p2.hors-ligne.v1.${userId}`;
const MAX = 50;

export function readQueue(userId: string): QueuedAnswer[] {
  try {
    const v = JSON.parse(localStorage.getItem(key(userId)) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}

function write(userId: string, q: QueuedAnswer[]) {
  if (q.length) localStorage.setItem(key(userId), JSON.stringify(q.slice(-MAX)));
  else localStorage.removeItem(key(userId));
  window.dispatchEvent(new Event("p2-offline-queue"));
}

/** Identifiant du compte porté par le jeton (sa première partie, en base64url). Lecture seule : la signature est vérifiée par le serveur. */
export function tokenUser(token: string): string | null {
  try {
    const p = JSON.parse(atob(token.split(".")[0]!.replace(/-/g, "+").replace(/_/g, "/"))) as { u?: unknown };
    return typeof p.u === "string" ? p.u : null;
  } catch { return null; }
}

export function enqueue(a: QueuedAnswer): boolean {
  const u = tokenUser(a.token);
  if (!u) return false;
  const q = readQueue(u).filter((x) => x.token !== a.token);
  write(u, [...q, a]);
  return true;
}

export function dropFromQueue(userId: string, token: string) {
  write(userId, readQueue(userId).filter((x) => x.token !== token));
}

/** Échec réseau (et non refus du serveur) : hors ligne ou requête coupée. */
export const isNetworkError = (e: unknown) => !navigator.onLine || e instanceof TypeError;
