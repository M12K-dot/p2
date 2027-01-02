/**
 * Lot 7 : adresse client non falsifiable pour les limites anti-abus, et file
 * des réponses gardées hors ligne (une par compte, sans doublon).
 */
import { describe, expect, it } from "vitest";

// Environnement navigateur minimal pour le module client de la file hors ligne.
const store = new Map<string, string>();
const events: string[] = [];
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
  window: { dispatchEvent: (e: Event) => { events.push(e.type); return true; } },
});

const { ipFromHeaders } = await import("@/server/auth/session");
const q = await import("@/lib/offline-queue");

const h = (o: Record<string, string>) => new Headers(o);

describe("adresse du client", () => {
  it("prend l'entrée ajoutée par le proxy, pas celle écrite par le client", () => {
    expect(ipFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 41.202.219.10" }), 1)).toBe("41.202.219.10");
    expect(ipFromHeaders(h({ "x-forwarded-for": "41.202.219.10" }), 1)).toBe("41.202.219.10");
    expect(ipFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 41.202.219.10, 10.0.0.2" }), 2)).toBe("41.202.219.10");
  });
  it("plus de sauts que d'entrées : la première ; sans en-tête : x-real-ip ou rien", () => {
    expect(ipFromHeaders(h({ "x-forwarded-for": "41.202.219.10" }), 3)).toBe("41.202.219.10");
    expect(ipFromHeaders(h({ "x-real-ip": "41.1.1.1" }), 1)).toBe("41.1.1.1");
    expect(ipFromHeaders(h({}), 1)).toBeNull();
    expect(ipFromHeaders(h({ "x-forwarded-for": " , " }), 1)).toBeNull();
  });
  it("valeur aberrante de TRUSTED_PROXY_HOPS : 1", () => {
    expect(ipFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 41.202.219.10" }), 0)).toBe("41.202.219.10");
    expect(ipFromHeaders(h({ "x-forwarded-for": "6.6.6.6, 41.202.219.10" }), Number.NaN)).toBe("41.202.219.10");
  });
});

describe("file des réponses hors ligne", () => {
  const ticket = (u: string, n: string) => `${Buffer.from(JSON.stringify({ v: 1, u, e: "x", n })).toString("base64url")}.signature`;
  const A = "11111111-1111-4111-8111-111111111111", Bu = "22222222-2222-4222-8222-222222222222";
  const item = (token: string) => ({ token, chapter: "equations-second-degre", lesson: "comprendre", answer: "3", hintsUsed: 0, durationMs: 9000, savedAt: Date.now() });

  it("range chaque réponse dans la file du compte porté par le jeton", () => {
    expect(q.tokenUser(ticket(A, "1"))).toBe(A);
    expect(q.enqueue(item(ticket(A, "1")))).toBe(true);
    expect(q.enqueue(item(ticket(Bu, "1")))).toBe(true);
    expect(q.readQueue(A)).toHaveLength(1);
    expect(q.readQueue(Bu)).toHaveLength(1);
    expect(events).toContain("p2-offline-queue");
  });
  it("une même réponse n'est gardée qu'une fois ; retirée après envoi", () => {
    q.enqueue(item(ticket(A, "1")));
    q.enqueue(item(ticket(A, "2")));
    expect(q.readQueue(A).map((x) => x.token)).toEqual([ticket(A, "1"), ticket(A, "2")]);
    q.dropFromQueue(A, ticket(A, "1"));
    expect(q.readQueue(A).map((x) => x.token)).toEqual([ticket(A, "2")]);
    q.dropFromQueue(A, ticket(A, "2"));
    expect(store.has(`p2.hors-ligne.v1.${A}`)).toBe(false);
  });
  it("jeton illisible : rien n'est gardé ; stockage corrompu : file vide", () => {
    expect(q.enqueue(item("pas-un-jeton"))).toBe(false);
    store.set(`p2.hors-ligne.v1.${Bu}`, "{corrompu");
    expect(q.readQueue(Bu)).toEqual([]);
  });
  it("au plus 50 réponses par compte", () => {
    for (let i = 0; i < 60; i++) q.enqueue(item(ticket(A, `n${i}`)));
    expect(q.readQueue(A)).toHaveLength(50);
    expect(q.readQueue(A)[0]!.token).toBe(ticket(A, "n10"));
  });
});
