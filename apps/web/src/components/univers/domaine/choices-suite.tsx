"use client";
import type { domaine } from "@p2/pedagogy/client";
import { LEVIERS } from "./couleurs";
import type { Panel } from "./choices";
import { cap } from "./mots";
import { Detail, Jauge, Keys, Note, pastille, type Opt } from "./outils";

/** Les panneaux des huit derniers modes. */
export function ChoicesSuite(p: Omit<Panel<unknown>, "w">) {
  const w = p.v.world;
  switch (p.v.mode) {
    case "la-porte-interdite": return <Porte {...p} w={w as domaine.PorteView} />;
    case "la-carte-incomplete": return <Carte {...p} w={w as domaine.CarteView} />;
    case "le-sauvetage": return <Sauvetage {...p} w={w as domaine.SauvetageView} />;
    case "la-double-mission": return <Double {...p} w={w as domaine.DoubleView} />;
    case "la-fausse-sortie": return <Sortie {...p} w={w as domaine.SortieView} />;
    case "la-nuit-de-l-evasion": return <Nuit {...p} w={w as domaine.NuitView} />;
    case "la-survie-en-foret": return <Foret {...p} w={w as domaine.ForetView} />;
    case "l-evasion-ultime": return <Ultime {...p} w={w as domaine.UltimeView} />;
  }
  return null;
}

function Porte({ w, d, set, t, brief, sub, n }: Panel<domaine.PorteView>) {
  const a = t.act.porte, at = d?.tourner as number | undefined, sens = (d?.sens as 1 | -1 | undefined) ?? 1, x = at === undefined ? null : w.locks[at]!, turn = (k: number, s: number) => t.mots.aiguille[(((w.locks[k]!.at + s) % 4) + 4) % 4]!;
  return (
    <>
      {x ? (
        <><Detail icon="serrure" title={cap(t.mots.serrure(at! + 1))} sub={sub(x)}>{a.after(turn(at!, 0), turn(at!, sens))} {x.link === at ? a.alone : `${a.links(x.link + 1, x.way === 1)} ${cap(t.mots.serrure(x.link + 1))}${t.colon}${a.after(turn(x.link, 0), turn(x.link, sens * x.way)).toLowerCase()}`} {w.need > 1 ? a.push(n(Math.max(0, x.push * sens)), n(w.need)) : ""}</Detail>
          <Keys label={a.turn} set={set} list={([-1, 1] as const).map((s) => ({ key: `${s}`, label: cap(t.mots.sens[s]!), on: sens === s, choice: { tourner: at!, sens: s }, icon: "tour" as const }))} /></>
      ) : null}
      <Keys label={a.where} set={set} list={w.locks.map((l, i) => ({ key: `${i}`, label: cap(t.mots.serrure(i + 1)), note: `${brief(l)}, ${l.at === 0 ? a.good : turn(i, 0)}`, on: at === i, choice: { tourner: i, sens }, icon: l.at === 0 ? ("lueur" as const) : ("serrure" as const) }))} />
    </>
  );
}

function Carte({ w, d, set, t, brief, sub, n }: Panel<domaine.CarteView>) {
  const a = t.act.carte, draw = d?.dessiner as number | undefined, hear = d?.ecouter as number | undefined, at = draw ?? hear, cell = (c: number) => t.mots.case(Math.floor(c / w.side), c % w.side), cap1 = (c: number) => cap(cell(c));
  const from = (c: number) => { const near = [c - w.side, c + 1, c + w.side, c - 1].filter((x, d) => x >= 0 && x < w.cells.length && (d !== 1 || x % w.side !== 0) && (d !== 3 || c % w.side !== 0) && w.cells[x]!.ways?.[(d + 2) % 4]); const best = near.sort((x, y) => (w.cells[y]!.draught ?? -1) - (w.cells[x]!.draught ?? -1))[0]; return best === undefined ? "" : w.cells[best]!.draught === null ? a.from(cell(best)) : `${a.from(cell(best))}, ${t.mots.airs[w.cells[best]!.draught!]}`; };
  return (
    <>
      {at !== undefined ? <Detail icon={draw !== undefined ? "plume" : "vent"} title={cap1(at)} sub={sub(w.cells[at]!)}>{draw !== undefined ? a.drawHint(n(w.cells[at]!.ink), n(w.ink)) : a.listenHint}</Detail> : null}
      <Keys label={a.draw} set={set} list={w.edge.map((c) => ({ key: `d${c}`, label: `${cap1(c)}, ${brief(w.cells[c]!)}`, note: from(c), on: draw === c, choice: { dessiner: c }, icon: "plume" as const }))} />
      {w.quiet.length ? <Keys label={a.listen} set={set} list={w.quiet.map((c) => ({ key: `e${c}`, label: cap1(c), note: w.cells[c]!.draught === null ? brief(w.cells[c]!) : t.mots.airs[w.cells[c]!.draught!], on: hear === c, choice: { ecouter: c }, icon: "vent" as const }))} /> : null}
    </>
  );
}

function Sauvetage({ v, w, d, set, t, brief, sub, n }: Panel<domaine.SauvetageView>) {
  const a = t.act.sauvetage, me = w.agents[v.me!]!, l = w.lanes[me.lane]!, k = d ? Object.keys(d)[0]! : "", arg = d?.[k] as number, x = k === "entrer" || k === "tenir" ? w.lanes[arg] : l;
  const text = (): [string, string, Opt["icon"]] => k === "entrer" ? [a.enter(arg + 1), a.enterHint(x!.mate, x!.left), "porte"] : k === "tenir" ? [a.hold(arg + 1), a.holdHint(n(x!.hold), n(w.holdNeed)), "main"] : k === "avancer" ? [a.go, a.goHint(l.mate - me.at), "pas"] : k === "ramener" ? [a.carry, a.carryHint(n(l.load), n(w.carry)), "main"] : [a.back, a.backHint, "tour"];
  const [title, hint, icon] = d ? text() : ["", "", undefined];
  const inside: Opt[] = ([["avancer", a.go, "pas"], ["ramener", a.carry, "main"], ["revenir", a.back, "tour"]] as const).filter(([y]) => w.can[y]).map(([y, label, i]) => ({ key: y, label, note: brief(l), on: k === y, choice: { [y]: true }, icon: i }));
  return (
    <>
      <Note icon={me.hall ? "porte" : "lampe"}>{me.hall ? a.hall : a.inside(me.lane + 1, me.at)}</Note>
      {d ? <Detail icon={icon} title={title} sub={x ? sub(x) : undefined}>{hint}</Detail> : null}
      {inside.length ? <Keys set={set} list={inside} /> : null}
      {w.can.entrer.length ? <Keys set={set} list={w.can.entrer.map((i) => ({ key: `e${i}`, label: a.enter(i + 1), note: brief(w.lanes[i]!), on: k === "entrer" && arg === i, choice: { entrer: i }, icon: "porte" as const }))} /> : null}
      {w.can.tenir.length ? <Keys set={set} list={w.can.tenir.map((i) => ({ key: `t${i}`, label: a.hold(i + 1), note: brief(w.lanes[i]!), on: k === "tenir" && arg === i, choice: { tenir: i }, icon: "main" as const }))} /> : null}
    </>
  );
}

const levier = (i: number) => pastille(LEVIERS[i]!.teinte, LEVIERS[i]!.signe);
function Double({ w, d, set, t, brief, sub, n }: Panel<domaine.DoubleView>) {
  const a = t.act.double, g = w.side ?? 0, us = w.groups[g]!, them = w.groups[1 - g]!, want = them.wants[them.at] ?? null, after = them.wants[them.at + 1] ?? null, lever = d?.levier as number | undefined, pour = (d?.pour as 0 | 1 | undefined) ?? 0;
  if (w.idle) return <><Note icon={g ? "lampe" : "lune"}>{a.side[g]}</Note><Detail icon="horaire" title={a.wait}>{a.waitHint}</Detail><Keys set={set} list={[{ key: "w", label: a.wait, on: !!d?.attendre, choice: { attendre: true }, icon: "horaire" }]} /></>;
  const row = (target: number | null, p: 0 | 1, lit: boolean, label: string) => (target === null || lit ? null : <Keys label={`${label}. ${a.wants(t.mots.leviers[target]!)}`} set={set} list={w.levers.map((x, i) => ({ key: `${p}${i}`, label: cap(t.mots.leviers[i]!), note: brief(x), on: lever === i && pour === p, choice: { levier: i, pour: p }, art: levier(i), off: i !== target }))} />);
  return (
    <>
      <Note icon={g ? "lampe" : "lune"}>{a.side[g]}</Note>
      {d?.franchir && us.topic ? <Detail icon="porte" title={a.cross} sub={sub(us.topic)}>{a.crossHint(n(us.push), n(w.doorNeed), us.lit)}</Detail> : lever !== undefined ? <Detail art={levier(lever)} title={cap(t.mots.leviers[lever]!)} sub={sub(w.levers[lever]!)}>{pour ? a.next : a.leverHint(n(them.light), n(w.leverNeed))}</Detail> : null}
      {us.topic ? <Keys set={set} list={[{ key: "f", label: a.cross, note: brief(us.topic), on: !!d?.franchir, choice: { franchir: true }, icon: "porte" }]} /> : null}
      {row(want, 0, them.lit, a.lever)}{row(after, 1, them.nextLit, a.next)}
    </>
  );
}

const INDICES = ["vent", "pas", "serrure", "lueur"] as const;
function Sortie({ w, d, set, t, brief, sub }: Panel<domaine.SortieView>) {
  const a = t.act.sortie, wing = d?.verifier as number | undefined, sign = d?.signe as number | undefined, out = d?.sortir as number | undefined;
  const state = (i: number) => { const x = w.doors[i]!; return w.barred.includes(i) ? a.barred : x.signs.includes(false) ? a.no : a.signs(x.signs.filter((y) => y === true).length); };
  return (
    <>
      {out !== undefined ? <Detail icon="porte" title={a.door(out + 1)} sub={sub(w.topics[4]!)}>{cap(state(out))}. {a.outHint}</Detail> : wing !== undefined && sign !== undefined ? <Detail icon={INDICES[sign]} title={`${cap(t.mots.indices[sign]!)}, ${t.mots.couloir(wing + 1)}`} sub={sub(w.topics[sign]!)}>{a.lookHint(wing * 3 + 1, wing * 3 + 2, wing * 3 + 3)}</Detail> : null}
      {Array.from({ length: w.wings }, (_, k) => <Keys key={k} label={`${a.look}${t.colon}${t.mots.couloir(k + 1)}`} set={set} list={INDICES.map((icon, i) => ({ key: `${k}${i}`, label: cap(t.mots.indices[i]!), note: w.seen.includes(k * 4 + i) ? a.seen : brief(w.topics[i]!), on: wing === k && sign === i, choice: { verifier: k, signe: i }, icon, off: w.seen.includes(k * 4 + i) }))} />)}
      <Keys label={a.out} set={set} list={w.doors.map((_, i) => ({ key: `s${i}`, label: a.door(i + 1), note: state(i), on: out === i, choice: { sortir: i }, icon: "porte" as const, off: w.barred.includes(i) }))} />
      <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="mb-1 text-left text-base font-bold">{a.table}</caption><thead><tr><td />{t.mots.indices.map((x) => <th key={x} scope="col" className="px-1 pb-1 text-left text-xs leading-tight font-bold">{cap(x)}</th>)}</tr></thead>
        <tbody>{w.doors.map((x, i) => <tr key={i} className="odd:bg-[#fbe7d6]"><th scope="row" className="px-2 py-1 text-left">{a.door(i + 1)}</th>{x.signs.map((y, k) => <td key={k} className="px-1 py-1 font-bold">{y === null ? "?" : y ? <span className="text-kola-600">✓</span> : <span className="text-piment-500">✗</span>}</td>)}</tr>)}</tbody></table></div>
    </>
  );
}

const METIER = ["eclaireur", "serrurier", "guetteur", "porteur"] as const;
function Nuit({ w, d, set, t, brief, sub, n }: Panel<domaine.NuitView>) {
  const a = t.act.nuit, job = d?.tache as number | undefined, m = w.mine, todo = (k: number) => cap(t.mots.travaux[w.place]![k]!);
  const nexts = w.next.filter((x): x is number => x !== null);
  return (
    <>
      {m ? <Note icon={METIER[m.role]}>{a.you(t.mots.metiers[m.role]!)}</Note> : null}
      <Jauge part={w.alert / w.alertMax} tint="#ef5b4c" label={cap(t.hud.alert(n(w.alert), w.alertMax))} />{w.watch === -1 ? <p className="text-sm">{a.unknown}</p> : null}
      {job !== undefined ? <Detail icon={METIER[w.jobs[job]!.role]} title={todo(job)} sub={sub(w.jobs[job]!)}>{a.hint(n(w.jobs[job]!.done), n(w.jobs[job]!.need))} {w.watch === job ? a.lamp : w.jobs[job]!.role === m?.role ? `${cap(a.mine)}.` : ""}</Detail> : d?.talent && m ? <Detail icon={METIER[m.role]} title={a.talent} sub={sub(w.jobs[m.role % 3]!)}>{t.mots.talents[m.role]} {a.talentHint}</Detail> : null}
      <Keys label={a.job} set={set} list={w.jobs.map((x, k) => { const done = x.done >= x.need - 0.01; return { key: `${k}`, label: todo(k), note: done ? a.done : `${brief(x)}, ${x.role === m?.role ? a.mine : a.other(t.mots.metiers[x.role]!)}`, on: job === k, choice: { tache: k }, icon: METIER[x.role], off: done }; })} />
      {m?.talent ? <Keys set={set} wide list={[{ key: "t", label: a.talent, note: t.mots.talents[m.role], on: !!d?.talent, choice: { talent: true }, icon: METIER[m.role] }]} /> : null}
      {nexts.length ? <p className="text-sm">{a.next(nexts.map(todo).join(", ").toLowerCase())}</p> : null}
    </>
  );
}

const TACHE = ["eau", "baies", "bois", "abri", "piste", "soin"] as const;
function Foret({ w, d, set, t, brief, sub, n }: Panel<domaine.ForetView>) {
  const a = t.act.foret, at = d?.faire as number | undefined;
  const note = (k: number) => (k < 4 ? (w.needs[k]! > 0 ? a.have(n(w.stock[k]!), n(w.needs[k]!)) : a.free) : k === 4 ? `${n(w.trail)} / ${n(w.trailNeed)}` : w.fatigue > 0 ? `${n(w.fatigue)} / ${n(w.fatigueMax)}` : a.rested), off = (k: number) => (k < 3 && w.site[k]! < 0.05) || (k === 5 && w.fatigue <= 0);
  return (
    <>
      <Note icon={w.sky === 1 ? "bois" : w.sky === 0 ? "lune" : "abri"}>{a.tonight(t.mots.cielsN[w.sky]!)}{w.tomorrow === null ? "" : `. ${a.tomorrow(t.mots.cielsN[w.tomorrow]!)}`}</Note>
      <Jauge part={w.fatigue / w.fatigueMax} tint="#ef5b4c" label={a.care(n(w.fatigue), n(w.fatigueMax)).replace(/\.$/, "")} />
      {at !== undefined ? <Detail icon={TACHE[at]} title={cap(t.mots.taches[at]!)} sub={sub(w.jobs[at]!)}>{at < 3 ? `${a.get(n(Math.min(w.gain, w.site[at]!)))} ${a.left(n(w.site[at]!))}` : at === 3 ? a.get(n(w.gain)) : at === 4 ? a.trail(n(w.trail), n(w.trailNeed)) : a.care(n(w.fatigue), n(w.fatigueMax))}</Detail> : null}
      <Keys label={a.job} set={set} list={w.jobs.map((x, k) => ({ key: `${k}`, label: `${cap(t.mots.taches[k]!)}, ${brief(x)}`, note: k < 3 && w.site[k]! < 0.05 ? a.gone : note(k), on: at === k, choice: { faire: k }, icon: TACHE[k], off: off(k) }))} />
    </>
  );
}

const BATISSE = ["manoir", "serre", "observatoire", "clocher"] as const;
function Ultime({ w, d, set, t, brief, sub, n }: Panel<domaine.UltimeView>) {
  const a = t.act.ultime, at = d?.batiment as number | undefined, x = at === undefined ? null : w.buildings[at]!;
  return (
    <>
      <Note icon="phare">{t.mots.semaines[w.week]}. <span className="font-normal">{t.mots.semainesAide[w.week]}</span></Note>{w.storm ? <p className="font-bold text-[var(--bleu)]">{a.storm}</p> : null}
      {w.gate ? (
        <><Jauge part={w.gate.done / w.gate.need} label={cap(t.hud.gate)} /><Detail icon="porte" title={a.gate} sub={w.week === 2 ? undefined : sub(w.gate)}>{a.gateHint(n(w.gate.done), n(w.gate.need))}</Detail><Keys set={set} list={[{ key: "g", label: a.gate, on: !!d?.grille, choice: { grille: true }, icon: "porte" }]} /></>
      ) : (
        <>{x ? <Detail icon={BATISSE[x.kind]} title={cap(t.mots.batisses[x.kind]!)} sub={sub(x)}>{a.hint(n(x.done), n(w.need))} {x.lit ? a.lit : ""} {a.kinds[x.kind]}{x.next ? ` ${a.soon}` : ""}</Detail> : null}
          <Keys label={a.where} set={set} list={w.buildings.map((y, i) => ({ key: `${i}`, label: cap(t.mots.batisses[y.kind]!), note: y.full ? a.full : `${brief(y)}, ${n(y.done)} / ${n(w.need)}`, on: at === i, choice: { batiment: i }, icon: y.lit ? ("phare" as const) : BATISSE[y.kind], off: y.full }))} /></>
      )}
    </>
  );
}
