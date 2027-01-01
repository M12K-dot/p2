import { FLOOR, MISSIONS, type MissionView } from "@p2/pedagogy/client";
import type { Ecrit, ModeVolume } from "./modes";

const monde = (c: Ecrit) => c.v.world as MissionView, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Ordre de la scène : les neuf salles puis soi, qu'on prend par le col ; au conseil, chaque siège. */
export const mission: ModeVolume = {
  geste: (c) => (monde(c).council ? "maintenir" : "glisser"), sonGeste: "papier",
  points: (c) => {
    const w = monde(c), t = c.t; if (w.council) return c.v.seats.map((s, i) => ({ nom: c.v.seats.length > 9 ? "" : s.short, long: `${t.act.accuse} ${s.short}`, ouvert: i !== c.v.me, alerte: true, discret: true, choix: { accuse: i, ...(c.d?.of ? { of: c.d.of } : {}) } }));
    const ici = { nom: "", long: t.act.stay, ouvert: w.at !== null, discret: true, choix: { to: w.at } }; return [...w.rooms.map((r, i) => ({ nom: i === w.at ? t.act.stay : c.sujet(r.subject), long: [cap(t.rooms[i]!), t.floors[FLOOR[i]!], c.lecon(r)].join(", "), ouvert: i === w.at || w.exits.includes(i), discret: true, choix: { to: i } })), ici];
  },
  glisse: (at, _de, c) => { const w = monde(c); return w.council ? { accuse: at, ...(c.d?.of ? { of: c.d.of } : {}) } : at < 9 && (at === w.at || w.exits.includes(at)) ? { to: at } : null; },
  choisi: (c) => { const w = monde(c), a = c.t.act, d = c.d; if (!d) return null; if (typeof d.accuse === "number") return { titre: `${a.accuse} ${c.nom(d.accuse)}`, sous: d.of ? c.t.missions[d.of as string] : a.which, note: a.accuseHint }; if (d.pass) return { titre: a.pass }; if (typeof d.to !== "number") return null; return { titre: d.to === w.at ? a.stay : cap(c.t.rooms[d.to]!), sous: c.lecon(w.rooms[d.to]!), note: c.t.floors[FLOOR[d.to]!] }; },
  invite: (c) => (monde(c).council ? c.t.volume.mission.hold : c.t.volume.mission.drag),
  ordres: (c) => { const w = monde(c), d = c.d, qui = typeof d?.accuse === "number"; return w.council ? [...MISSIONS.map((k) => ({ key: k, label: c.t.missions[k]!, on: d?.of === k, off: !qui, choix: { accuse: d?.accuse, of: k } })), { key: "rien", label: c.t.act.pass, on: !!d?.pass, ton: "aide" as const, choix: { pass: true } }] : []; },
  bouton: (c) => (monde(c).council ? (c.d?.pass ? c.t.act.pass : c.t.act.accuse) : c.d?.to === monde(c).at ? c.t.volume.mission.search : c.t.act.go),
  titre: (c) => (monde(c).council ? c.t.volume.mission.council : c.v.modeName),
  detail: (c) => { const t = c.t; return <>{monde(c).missions.map((m) => <span key={m.kind} className="w-full text-craie-jaune">{`${t.missions[m.kind]} ${m.done}/${m.need}${t.colon}`}<span className="font-normal text-[#fff8e8]">{t.mission[m.kind]!(m.rooms.map((r) => `${t.rooms[r]}${m.marks.includes(r) ? " ✓" : ""}`).join(", "), m.on === null ? "" : c.v.seats[m.on]!.short)}</span></span>)}</>; },
  dire: (x, c) => { const k = c.t.volume.mission, n = (i = 0) => c.nom(i), m = monde(c).missions.find((q) => q.done < q.need); switch (x.sorte) { case "avance": return `${x.n ?? 1} / ${m?.need ?? x.n ?? 1}`; case "accompli": return k.done; case "calme": return k.quiet; case "croise": case "bruit": return n(x.qui); case "vacarme": return k.loud; case "conseil": return k.council; case "accuse": return k.accuses(n(x.qui)); case "perce": return k.caught; case "fausse": return k.wrong; case "personne": return k.nobody; default: return undefined; } },
};
