/** Scènes de référence : le ton, la longueur et les trois profondeurs attendues partout ailleurs. */
import { type Scenes, graphe, mes } from "../cas-kit";
import { body, fl, round, tri } from "../kit";

export const CAS_MODELE = {
  "p-vitesse": [
    /** Le bus de Yaoundé à Douala. */
    (r, d, c) => {
      const v = r.pick([60, 70, 75, 80]), h = r.pick([2, 3, 4]), D = v * h, stop = r.pick([30, 60]), total = h + stop / 60;
      const f = [["v = distance ÷ durée.", "v = distance ÷ time."]] as [string, string][];
      if (d === 1) return mes(r, c, [`Un bus relie deux villes distantes de ${D} km en ${h} h.`, `A bus travels between two towns ${D} km apart in ${h} h.`], ["Règle le compteur sur sa vitesse moyenne.", "Set the speedometer to its average speed."], [["Vitesse", "Speed"], "km/h", v, 5, "aiguille"],
        [[D, "C'est la distance : il reste à la partager en heures.", "That is the distance: share it between the hours."]], [[`v = ${D} ÷ ${h} = ${v} km/h.`, `v = ${D} ÷ ${h} = ${v} km/h.`]], f);
      if (d === 2) return mes(r, c, [`Un bus roule ${h} h, en tout ${D} km, et s'arrête en plus ${stop} min pour les passagers. Il est parti à 6 h.`, `A bus drives for ${h} h and covers ${D} km. It also stops for ${stop} min to let passengers on. It leaves at 6:00.`], ["Règle sa vitesse moyenne sur tout le trajet, arrêt compris.", "Set its average speed for the whole trip, stop included."], [["Vitesse", "Speed"], "km/h", round(D / total, 1), 1, "aiguille", 1],
        [[v, "L'arrêt compte aussi : le bus n'avance pas, mais le temps passe.", "The stop counts too: the bus stands still but time goes by."]], [[`Durée totale : ${h} h + ${stop} min = ${fl(c, total)} h.`, `Total time: ${h} h + ${stop} min = ${fl(c, total)} h.`], [`v = ${D} ÷ ${fl(c, total)} ≈ ${fl(c, round(D / total, 0))} km/h.`, `v = ${D} ÷ ${fl(c, total)} ≈ ${fl(c, round(D / total, 0))} km/h.`]],
        [["Ajoute l'arrêt à la durée du trajet, en heures.", "Add the stop to the driving time, in hours."], ...f]);
      const v2 = v + r.pick([10, 20]), gap = round((D / v - D / v2) * 60, 0);
      return mes(r, c, [`Deux bus partent ensemble pour une ville à ${D} km. Le premier roule à ${v} km/h de moyenne, le second à ${v2} km/h.`, `Two buses leave together for a town ${D} km away. The first averages ${v} km/h, the second ${v2} km/h.`], ["Règle l'avance du second bus à l'arrivée, à la minute près.", "Set how far ahead the second bus arrives, to the nearest minute."], [["Avance", "Lead"], "min", gap, 1, "compteur", 1],
        [[v2 - v, "C'est l'écart des vitesses, pas celui des durées.", "That is the difference in speed, not in time."]], [[`Premier bus : ${D} ÷ ${v} = ${fl(c, round(D / v, 2))} h. Second : ${D} ÷ ${v2} ≈ ${fl(c, round(D / v2, 2))} h.`, `First bus: ${D} ÷ ${v} = ${fl(c, round(D / v, 2))} h. Second: ${D} ÷ ${v2} ≈ ${fl(c, round(D / v2, 2))} h.`], [`L'écart, multiplié par 60 : environ ${gap} min.`, `The gap, times 60: about ${gap} min.`]],
        [["Calcule la durée de chaque trajet : distance ÷ vitesse.", "Work out each trip's time: distance ÷ speed."], ["Une heure vaut 60 minutes.", "One hour is 60 minutes."]]);
    },
    /** La course à pied, chronométrée tous les tours de piste. */
    (r, d, c) => {
      const v = r.pick([4, 5, 6]), dt = r.pick([5, 10, 20]), n = 5, xs = Array.from({ length: n }, (_, i) => i * dt), rest = d === 3 ? r.int(2, 3) : -1;
      const ys = xs.map((_, i) => (i <= rest || rest < 0 ? i : i - 1) * v * dt), step = (v * dt) / 2;
      const st: [string, string] = d === 3 ? [`Une élève court à ${v} m/s. Entre ${rest * dt} s et ${(rest + 1) * dt} s, elle s'arrête pour refaire son lacet, puis repart à la même vitesse.`, `A pupil runs at ${v} m/s. Between ${rest * dt} s and ${(rest + 1) * dt} s she stops to tie a lace, then runs on at the same speed.`]
        : d === 2 ? [`Une élève court à vitesse constante : ${v * 60} m par minute.`, `A pupil runs at a steady ${v * 60} m per minute.`] : [`Une élève court à vitesse constante : ${v} m chaque seconde.`, `A pupil runs at a steady speed: ${v} m every second.`];
      return body(c, st, ["Trace le graphe de la distance parcourue.", "Draw the graph of the distance covered."], graphe(c, { x: ["Temps (s)", "Time (s)"], y: ["Distance (m)", "Distance (m)"], xs, ys, step, given: xs.map((_, i) => i === 0) }),
        [...(d === 2 ? [[`${v * 60} m par minute, c'est ${v} m par seconde.`, `${v * 60} m per minute is ${v} m per second.`] as [string, string]] : []), [`Toutes les ${dt} s, la distance augmente de ${v} × ${dt} = ${v * dt} m.`, `Every ${dt} s the distance grows by ${v} × ${dt} = ${v * dt} m.`], ...(d === 3 ? [["Pendant l'arrêt, la distance ne change pas : le graphe est plat.", "During the stop the distance does not change: the graph is flat."] as [string, string]] : [])],
        [["Distance = vitesse × durée.", "Distance = speed × time."], ["Commence par le premier intervalle, puis continue pas à pas.", "Start with the first interval, then go step by step."]]);
    },
    /** Qui va le plus vite ? Des vitesses données dans des unités différentes. */
    (r, d, c) => d === 3
      ? tri(r, d, c, ["Des vitesses relevées au bord de la route et sur le stade, chacune dans son unité.", "Speeds measured by the road and on the sports field, each in its own unit."], ["Range-les en trois groupes.", "Sort them into three groups."],
        [["Moins de 10 m/s", "Below 10 m/s"], ["De 10 à 20 m/s", "From 10 to 20 m/s"], ["Plus de 20 m/s", "Above 20 m/s"]],
        [["pirogue : 2 km en 20 min", "canoe: 2 km in 20 min", 0, "2 000 ÷ 1 200 ≈ 1,7 m/s.", "2,000 ÷ 1,200 ≈ 1.7 m/s."], ["vélo : 27 km/h", "bicycle: 27 km/h", 0, "27 ÷ 3,6 = 7,5 m/s.", "27 ÷ 3.6 = 7.5 m/s."], ["coureur : 100 m en 12 s", "runner: 100 m in 12 s", 0, "100 ÷ 12 ≈ 8,3 m/s.", "100 ÷ 12 ≈ 8.3 m/s."], ["moto : 54 km/h", "motorbike: 54 km/h", 1, "54 ÷ 3,6 = 15 m/s.", "54 ÷ 3.6 = 15 m/s."], ["camion : 1 km en 1 min", "lorry: 1 km in 1 min", 1, "1 000 ÷ 60 ≈ 17 m/s.", "1,000 ÷ 60 ≈ 17 m/s."], ["voiture : 1 km en 45 s", "car: 1 km in 45 s", 2, "1 000 ÷ 45 ≈ 22 m/s.", "1,000 ÷ 45 ≈ 22 m/s."], ["train : 90 km/h", "train: 90 km/h", 2, "90 ÷ 3,6 = 25 m/s.", "90 ÷ 3.6 = 25 m/s."], ["avion au décollage : 270 km/h", "plane taking off: 270 km/h", 2, "270 ÷ 3,6 = 75 m/s.", "270 ÷ 3.6 = 75 m/s."]],
        [["De km/h à m/s, on divise par 3,6.", "From km/h to m/s, divide by 3.6."], ["Mets chaque distance en mètres et chaque durée en secondes.", "Put every distance in metres and every time in seconds."]], [4, 6, 8])
      : tri(r, d, c, ["Des vitesses relevées au bord de la route et sur le stade.", "Speeds measured by the road and on the sports field."], d === 1 ? ["Plus vite ou moins vite que 36 km/h ?", "Faster or slower than 36 km/h?"] : ["36 km/h, c'est 10 m/s. Range chaque vitesse : au-dessus ou en dessous ?", "36 km/h is 10 m/s. Sort each speed: above or below?"],
        [["Moins de 36 km/h", "Below 36 km/h"], ["Plus de 36 km/h", "Above 36 km/h"]],
        d === 1 ? [["marcheur : 5 km/h", "walker: 5 km/h", 0], ["vélo : 18 km/h", "bicycle: 18 km/h", 0], ["pousse-pousse : 10 km/h", "handcart: 10 km/h", 0], ["moto : 50 km/h", "motorbike: 50 km/h", 1], ["bus : 80 km/h", "bus: 80 km/h", 1], ["train : 70 km/h", "train: 70 km/h", 1]]
          : [["marcheur : 1,5 m/s", "walker: 1.5 m/s", 0, "1,5 × 3,6 = 5,4 km/h.", "1.5 × 3.6 = 5.4 km/h."], ["vélo : 6 m/s", "bicycle: 6 m/s", 0, "6 × 3,6 = 21,6 km/h.", "6 × 3.6 = 21.6 km/h."], ["coureur : 8 m/s", "runner: 8 m/s", 0, "8 × 3,6 = 28,8 km/h.", "8 × 3.6 = 28.8 km/h."], ["moto : 15 m/s", "motorbike: 15 m/s", 1, "15 × 3,6 = 54 km/h.", "15 × 3.6 = 54 km/h."], ["bus : 1 200 m par minute", "bus: 1,200 m per minute", 1, "1 200 ÷ 60 = 20 m/s, plus que 10 m/s.", "1,200 ÷ 60 = 20 m/s, more than 10 m/s."], ["train : 25 m/s", "train: 25 m/s", 1, "25 × 3,6 = 90 km/h.", "25 × 3.6 = 90 km/h."]],
        [["De m/s à km/h, on multiplie par 3,6.", "From m/s to km/h, multiply by 3.6."], ["Ramène chaque vitesse à une seule unité avant de comparer.", "Turn every speed into one unit before you compare."]], [4, 5, 8]),
  ],
} satisfies Scenes;
