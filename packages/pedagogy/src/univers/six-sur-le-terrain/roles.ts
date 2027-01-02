/**
 * Les Six Rôles. Six postes sur le terrain, et chacun répond à sa façon : le serveur calcule, le libéro range,
 * le passeur ordonne, le central règle, le receveur construit, le pointu prend ce qui vient, en plus dur.
 *
 * On choisit son poste au début et à la mi-temps ; une place déjà prise laisse la suivante. Ensuite, chaque
 * échange se joue en deux duels. Le service contre le libéro : un point s'il passe. L'attaque contre le bloc :
 * le pointu frappe, le passeur ajoute de la force, le central et le receveur d'en face répondent ; deux points
 * si elle passe, un point au bloc s'il tient. Oser rend la question plus dure et le geste plus fort.
 */
import type { Rng } from "../../rng";
import type { AnswerShape, Topic } from "../moteur";
import { bilanMatch, cran, entier, jeu, membres, oui, part, suite, sujet, tire, z, type Camp, type Score, type Socle, type Sujet } from "./commun";
import { CENTRAL, FORMES, LIBERO, PASSEUR, POINTU, RECEVEUR, SERVEUR } from "./listes";

const Rules = z.object({ rounds: z.int().min(6).max(20).default(12), shortRounds: z.int().min(5).max(12).default(8), service: z.int().min(1).max(4).default(1), attaque: z.int().min(1).max(5).default(2), contre: z.int().min(0).max(4).default(1) });
type R = z.infer<typeof Rules>;
type Case = { topic: Topic; forme: AnswerShape };
type S = Socle & { r: R; pool: Topic[]; postes: Case[]; poste: number[]; score: Score };
export type RolesChoice = { poste: number } | { ose: boolean };
export type RolesView = { round: number; rounds: number; phase: "postes" | "echange"; mi: number; score: Score; postes: (Sujet & { forme: AnswerShape })[]; poste: number[]; mien: number | null; points: { service: number; attaque: number; contre: number } };
const mi = (s: Pick<S, "rounds">) => 1 + Math.ceil(s.rounds / 2), phase = (s: S) => (s.round === 1 || s.round === mi(s) ? "postes" : "echange");
/** Un sujet par poste, avec la façon de répondre du poste quand le programme la permet. */
function distribue(pool: readonly Topic[], r: Rng): Case[] {
  const vus = new Set<string>();
  return FORMES.map((f) => { const l = r.shuffle(pool), bons = f ? l.filter((t) => t.shapes.includes(f)) : l, t = bons.find((x) => !vus.has(x.id)) ?? bons[0] ?? l.find((x) => !vus.has(x.id)) ?? l[0]!; vus.add(t.id); return { topic: t, forme: f && t.shapes.includes(f) ? f : t.shapes.includes("calculer") ? "calculer" : t.shapes[0] ?? "calculer" }; });
}

export const roles = jeu<S, RolesChoice, RolesView, R>({
  rules: Rules, variants: ["classique", "six-sans-filet"], seats: { min: 2, max: 24, fill: 12 }, teams: 2, shapes: true, room: (n) => (n <= 12 ? 12 : 24),
  setup(o, r, b) { const pool = tire(o.topics, Math.max(8, o.topics.length), r), rounds = o.short ? o.rules.shortRounds : o.rules.rounds; return { ...b, r: o.rules, rounds, pool, postes: distribue(pool, r), poste: o.seats.map(() => -1), score: [0, 0] }; },
  check: (s, _i, raw) => (phase(s) === "postes" ? { poste: entier(raw, "poste", 0, 5) } : { ose: oui(raw, "ose") }),
  demand(s, i, c) { if ("poste" in c) return null; const p = s.postes[Math.max(0, s.poste[i]!)]!; return { topic: p.topic.id, shape: p.forme, difficulty: cran(s.base, Number(c.ose) + Number(s.poste[i] === POINTU)) }; },
  bot: (s, i, r) => (phase(s) === "postes" ? { poste: (membres(s, s.equipe[i]!).indexOf(i) + r.int(0, 1)) % 6 } : { ose: r.next() < 0.3 }),
  shares: (s, a, b) => s.equipe[a] === s.equipe[b],
  joue(s, coups, _r, ev) {
    if (phase(s) === "postes") {
      for (const t of [0, 1]) {
        const l = membres(s, t), pris = suite(6).map(() => 0), pose = (i: number, p: number) => { s.poste[i] = p; pris[p]!++; };
        for (const i of l) s.poste[i] = -1;
        const veut = new Map(coups.flatMap((c) => ("poste" in c.c ? [[c.s, c.c.poste] as const] : []))), plein = () => Math.min(...pris);
        for (const i of l) { const p = veut.get(i); if (p !== undefined && pris[p] === plein()) pose(i, p); }
        for (const i of l) if (s.poste[i]! < 0) { const d = veut.get(i) ?? 0, p = suite(6).map((k) => (d + k) % 6).find((k) => pris[k] === plein())!; pose(i, p); }
      }
      s.equipe.forEach((_, i) => ev.push({ k: "poste", s: i, t: s.poste[i]! })); return;
    }
    const au = (t: number, p: number) => coups.filter((c) => c.ok && "ose" in c.c && s.equipe[c.s] === t && s.poste[c.s] === p), f = (t: number, p: number) => Math.max(0, ...au(t, p).map((c) => 1 + Number("ose" in c.c && c.c.ose)));
    for (const c of coups) if (c.ok) s.apport[c.s]! += part(1, c); else ev.push({ k: "rate", s: c.s, t: s.poste[c.s]! });
    for (const t of [0, 1] as Camp[]) {
      const u = (1 - t) as Camp, sert = au(t, SERVEUR)[0], tape = au(t, POINTU)[0];
      if (sert) { const lib = au(u, LIBERO)[0]; if (f(t, SERVEUR) > f(u, LIBERO)) { s.score[t] += s.r.service; s.apport[sert.s]! += 10; ev.push({ k: "ace", s: sert.s, t, n: s.r.service }); } else ev.push({ k: "recu", s: lib!.s, o: sert.s, t: u }); }
      if (tape) {
        const passe = au(t, PASSEUR)[0], bloc = au(u, CENTRAL)[0] ?? au(u, RECEVEUR)[0], a = f(t, POINTU) + Number(!!passe), d = s.variant === "six-sans-filet" ? 0 : f(u, CENTRAL) + Number(f(u, RECEVEUR) > 0);
        if (passe) ev.push({ k: "passe", s: passe.s, o: tape.s, t });
        if (a > d) { s.score[t] += s.r.attaque; s.apport[tape.s]! += 20; if (passe) s.apport[passe.s]! += 10; ev.push({ k: "attaque", s: tape.s, t, n: s.r.attaque }); }
        else if (bloc) { s.score[u] += s.r.contre; s.apport[bloc.s]! += 10; ev.push({ k: "contre", s: bloc.s, o: tape.s, t: u, n: s.r.contre }); }
      }
    }
  },
  suite(s, r) { if (s.round === mi(s)) s.postes = distribue(s.pool, r); },
  bilan: (s) => bilanMatch(s, s.score, { reason: "match-gagne" }),
  view: (s, i) => ({ round: s.round, rounds: s.rounds, phase: phase(s), mi: mi(s), score: [...s.score], postes: s.postes.map((p) => ({ ...sujet(p.topic), forme: p.forme })), poste: [...s.poste], mien: i === null || s.poste[i]! < 0 ? null : s.poste[i]!, points: { service: s.r.service, attaque: s.r.attaque, contre: s.r.contre } }),
});
