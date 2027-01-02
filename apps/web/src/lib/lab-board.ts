import type { LabView } from "@p2/pedagogy/client";

/** Plateaux de laboratoire : position de départ, et « peut-on valider ? ». Sans React, pour les tests. */
const count = (v: string, sep = ",") => v.split(sep).filter(Boolean).length;

/** Valeur de départ : appareils à leur cran initial, compteurs à zéro, flèches nulles, rien de posé. */
export function labStart(b: LabView): string {
  switch (b.kind) {
    case "gauge": return b.gauges.map((g) => g.start).join(";");
    case "lab": return String(b.answer.start);
    case "vect": return b.arrows.filter((a) => !a.fixed).map(() => "0,0").join(";");
    case "plot": return b.fixed.map((k) => k ?? 0).join(",");
    case "balance": return [...b.left, ...b.right].map(() => 0).join(",");
    case "count": return b.items.map((i) => i.fixed ?? Math.min(i.max, Math.max(i.min, 0))).join(",");
    case "molecule": return b.start;
    case "angle": return String(b.start);
    case "wave": return b.mode === "loops" ? "1" : ["1", b.ref ? b.ref.per : 4, ...(b.shift ? [0] : [])].join(";");
    case "cells": return "0".repeat(b.cols * b.rows);
    case "touche": return "0".repeat(b.lines.flat().length);
    default: return "";
  }
}

/** Le bouton « Valider » attend que chaque pièce soit posée ; un plateau jamais touché ne part pas. */
export function labReady(b: LabView, v: string): boolean {
  switch (b.kind) {
    case "place": {
      const placed = v.split(";").reduce((n, p) => n + count(p.split("=")[1] ?? ""), 0), single = b.spots.filter((s) => !s.many).length;
      // les intrus restent dans la réserve : il suffit que chaque zone simple soit remplie, ou qu'on ait posé ce qu'il faut quand il y a plus de places que d'étiquettes
      if (single) return v.split(";").filter((p) => /=./.test(p)).length >= (b.need ?? b.spots.length);
      return placed === b.chips.length;
    }
    case "circuit": return count(v) === b.slots.filter((s) => !s.fixed).length;
    case "lever": return count(v) === b.chips.length;
    case "logic": return count(v) === b.net.length;
    case "moves": case "ptable": case "optic": return v !== "";
    case "levels": return /^\d>\d$/.test(v);
    case "molecule": return v !== "" && v !== "|";
    case "cells": case "touche": return v.includes("1");
    case "balance": return v.split(",").every((k) => Number(k) > 0);
    // zéro partout, ou la première onde venue, peut être la bonne réponse
    case "count": case "vect": case "wave": case "plot": return true;
    default: return v !== labStart(b);
  }
}
