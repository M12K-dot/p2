/**
 * Situations, lot 3 : géométrie (voir gen-situ-kit.ts pour les règles).
 * Volumes, homothétie, droites remarquables, espace, réduction, Thalès, angles et cercle,
 * trigonométrie, arcs et secteurs, barycentre : chaque situation est une vraie scène différente.
 */
import { type Q, choice, eqQ, formatQ, gcd, multi, num, q, z } from "./core";
import { type Case, situ, two } from "./gen-situ-kit";

type Pit = readonly (readonly [Q | number, string])[];
/** Rationnel qui s'écrit avec un nombre fini de décimales. */
const fin = (x: Q) => { let d = x.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; };
const nq = (x: Q, pit: Pit = []) => num(x, { ...(fin(x) ? { decimal: true } : {}), pit });
const V2 = (x: number, y: number) => `(${z(x)} ; ${z(y)})`;
/** Négatif entre parenthèses dans un calcul. */
const pz = (x: number) => (x < 0 ? `(${z(x)})` : String(x));

// ── Volumes ──
/** Un silo : cylindre surmonté d'un toit conique. */
const silo: Case = (r, d, c) => {
  const R = r.int(2, 6), H = r.int(3, 9), h = 3 * r.int(1, 3), cone = (R * R * h) / 3, tot = R * R * H + cone;
  const st = c.t(`Un silo à grains près de Ngaoundéré est un cylindre de rayon ${R} m et de hauteur ${H} m, surmonté d'un toit conique de même rayon et de hauteur ${h} m.`, `A grain silo near Ngaoundere is a cylinder of radius ${R} m and height ${H} m, topped by a cone-shaped roof with the same radius and height ${h} m.`);
  const hints = [c.t("Cylindre : π × R² × h. Cône : π × R² × h ÷ 3.", "Cylinder: π × R² × h. Cone: π × R² × h ÷ 3.")];
  const sCyl = `π × ${R}² × ${H} = ${R * R * H}π`, sCone = `π × ${R}² × ${h} ÷ 3 = ${cone}π`;
  if (d === 1) return {
    statement: st, question: c.t("Le volume du toit est kπ m³. Combien vaut k ?", "The volume of the roof is kπ m³. What is k?"), input: "number",
    spec: num(cone, { pit: [[R * R * h, c.t("C'est le volume d'un cylindre : un cône n'en remplit que le tiers.", "That is the volume of a cylinder: a cone fills only one third of it.")], [tot, c.t("On demande seulement le toit.", "Only the roof is asked for.")]] }),
    solution: [sCone, `k = ${cone}`], hints,
  };
  if (d === 2) return {
    statement: st, question: c.t("Le volume total du silo est kπ m³. Combien vaut k ?", "The total volume of the silo is kπ m³. What is k?"), input: "number",
    spec: num(tot, { pit: [[R * R * (H + h), c.t("Le toit est un cône : son volume se divise par 3.", "The roof is a cone: its volume is divided by 3.")]] }),
    solution: [c.t(`Cylindre : ${sCyl}`, `Cylinder: ${sCyl}`), c.t(`Toit : ${sCone}`, `Roof: ${sCone}`), `k = ${R * R * H} + ${cone} = ${tot}`], hints,
  };
  const x = r.int(1, H - 1), f = q(3 * x, 3 * H + h);
  return {
    statement: `${st} ${c.t(`Le grain monte à ${x} m de hauteur dans le cylindre.`, `The grain reaches a height of ${x} m in the cylinder.`)}`,
    question: c.t("Donne k (volume total kπ m³) et la fraction du volume du silo occupée par le grain.", "Give k (total volume kπ m³) and the fraction of the silo's volume filled with grain."),
    ...multi([["k", "k", num(tot)], ["f", c.t("Fraction remplie", "Fraction filled"), num(f, { pit: [[q(x, H), c.t("Le toit fait aussi partie du volume du silo.", "The roof is part of the silo's volume too.")]] })]]),
    solution: [`k = ${R * R * H} + ${cone} = ${tot}`, c.t(`Grain : π × ${R}² × ${x} = ${R * R * x}π`, `Grain: π × ${R}² × ${x} = ${R * R * x}π`), eqQ(`${R * R * x}/${tot}`, f)], hints,
  };
};

/** Une tente en forme de pyramide : volume d'air, hauteur, toile. */
const tente: Case = (r, d, c) => {
  const hints = [c.t("Volume d'une pyramide : aire de la base × hauteur ÷ 3.", "Volume of a pyramid: base area × height ÷ 3.")];
  if (d < 3) {
    let L = 0, W = 0, h = 0;
    do { L = r.int(3, 6); W = r.int(2, 5); h = r.int(2, 4); } while ((L * W * h) % 3 || L === W);
    const V = (L * W * h) / 3;
    if (d === 1) return {
      statement: c.t(`Une tente de scouts à Kribi est une pyramide à base rectangulaire de ${L} m sur ${W} m ; sa hauteur est ${h} m.`, `A scout tent at Kribi is a pyramid on a ${L} m by ${W} m rectangle base; its height is ${h} m.`),
      question: c.t("Quel volume d'air contient-elle, en m³ ?", "What volume of air does it hold, in m³?"), input: "number",
      spec: num(V, { pit: [[L * W * h, c.t("C'est le volume du pavé : une pyramide n'en remplit que le tiers.", "That is the volume of the cuboid: a pyramid fills only one third of it.")]] }),
      solution: [c.t(`Aire de la base : ${L} × ${W} = ${L * W} m²`, `Base area: ${L} × ${W} = ${L * W} m²`), `V = ${L * W} × ${h} ÷ 3 = ${V}`], hints,
    };
    return {
      statement: c.t(`Une tente de scouts à Kribi est une pyramide à base rectangulaire de ${L} m sur ${W} m, qui contient ${V} m³ d'air.`, `A scout tent at Kribi is a pyramid on a ${L} m by ${W} m rectangle base and holds ${V} m³ of air.`),
      question: c.t("Quelle est sa hauteur, en m ?", "What is its height, in m?"), input: "number",
      spec: nq(q(3 * V, L * W), [[q(V, L * W), c.t("Tu as oublié le « ÷ 3 » de la formule : multiplie par 3.", "You forgot the \"÷ 3\" of the formula: multiply by 3.")]]),
      solution: [`${V} = ${L * W} × h ÷ 3`, `h = 3 × ${V} ÷ ${L * W} = ${h}`], hints,
    };
  }
  const [a, hh, l] = r.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [6, 8, 10], [8, 6, 10]] as const), s = 2 * a, V = (s * s * hh) / 3, lat = 2 * s * l;
  return {
    statement: c.t(`Une tente de scouts à Kribi est une pyramide à base carrée de ${s} m de côté et de hauteur ${hh} m. Ses quatre faces triangulaires sont en toile.`, `A scout tent at Kribi is a pyramid on a square base of side ${s} m, with height ${hh} m. Its four triangle-shaped sides are made of canvas.`),
    question: c.t("Trouve le volume d'air, en m³, et l'aire de toile des quatre faces, en m².", "Find the volume of air, in m³, and the area of canvas for the four sides, in m²."),
    ...multi([["v", c.t("Volume (m³)", "Volume (m³)"), num(V)], ["a", c.t("Toile (m²)", "Canvas (m²)"), num(lat, { pit: [[2 * s * hh, c.t("La hauteur d'une face n'est pas la hauteur de la pyramide : utilise Pythagore.", "The height of a side is not the height of the pyramid: use Pythagoras.")]] })]]),
    solution: [`V = ${s}² × ${hh} ÷ 3 = ${c.n(V)}`, c.t(`Hauteur d'une face : √(${hh}² + ${a}²) = ${l}`, `Slant height of a side: √(${hh}² + ${a}²) = ${l}`), `4 × ${s} × ${l} ÷ 2 = ${lat}`],
    hints: [...hints, c.t("La hauteur d'une face va du sommet au milieu d'un côté de la base.", "The slant height goes from the top to the midpoint of a base edge.")],
  };
};

/** Sphères : cuir d'un ballon, calebasse, boules coulées dans un cylindre. */
const boule: Case = (r, d, c) => {
  const hints = [c.t("Sphère : aire 4πR², volume 4πR³ ÷ 3.", "Sphere: area 4πR², volume 4πR³ ÷ 3.")];
  if (d === 1) {
    const R = r.int(2, 12);
    return {
      statement: c.t(`Un ballon de football en cuir, fabriqué à Douala, est une sphère de rayon ${R} cm.`, `A leather football made in Douala is a sphere of radius ${R} cm.`),
      question: c.t("L'aire du cuir qui le recouvre est kπ cm². Combien vaut k ?", "The area of leather that covers it is kπ cm². What is k?"), input: "number",
      spec: num(4 * R * R, { pit: [[R * R, c.t("C'est l'aire d'un disque : la sphère en vaut quatre.", "That is the area of one disc: the sphere is worth four of them.")], [2 * R * R, c.t("L'aire d'une sphère est 4πR², pas 2πR².", "The area of a sphere is 4πR², not 2πR².")]] }),
      solution: [`A = 4 × π × ${R}² = ${4 * R * R}π`, `k = ${4 * R * R}`], hints,
    };
  }
  if (d === 2) {
    const R = 3 * r.int(1, 5), V = (2 * R ** 3) / 3;
    return {
      statement: c.t(`Une calebasse de Maroua a la forme d'une demi-sphère de rayon intérieur ${R} cm.`, `A calabash bowl from Maroua is a half sphere with inner radius ${R} cm.`),
      question: c.t("Sa contenance est kπ cm³. Combien vaut k ?", "Its capacity is kπ cm³. What is k?"), input: "number",
      spec: num(V, { pit: [[(4 * R ** 3) / 3, c.t("C'est la sphère entière : la calebasse en est la moitié.", "That is the whole sphere: the bowl is half of it.")], [2 * R * R, c.t("C'est une aire, pas un volume : le rayon va au cube.", "That is an area, not a volume: the radius is cubed.")]] }),
      solution: [`V = 4 × π × ${R}³ ÷ 3 ÷ 2`, `V = ${c.n(V)}π`], hints,
    };
  }
  let rho = 1, R = 2, n = 4, H = 0;
  for (;;) { rho = r.int(1, 3); R = r.int(2, 8); n = r.int(4, 30); const t = 4 * n * rho ** 3; if (t % (3 * R * R) === 0 && t / (3 * R * R) >= 2 && t / (3 * R * R) <= 40) { H = t / (3 * R * R); break; } }
  const ball = q(4 * rho ** 3, 3);
  return {
    statement: c.t(`Un forgeron de Maroua fait fondre un cylindre de métal de rayon ${R} cm et de hauteur ${H} cm, et coule tout le métal en petites boules de rayon ${rho} cm.`, `A blacksmith in Maroua melts a metal cylinder of radius ${R} cm and height ${H} cm and casts all the metal into small balls of radius ${rho} cm.`),
    question: c.t("Combien de boules obtient-on ?", "How many balls can be made?"), input: "number",
    spec: num(n, { pit: [[q(R * R * H, rho ** 3), c.t("Le volume d'une boule est 4πr³ ÷ 3, pas πr³.", "The volume of a ball is 4πr³ ÷ 3, not πr³.")]] }),
    solution: [c.t(`Cylindre : π × ${R}² × ${H} = ${R * R * H}π`, `Cylinder: π × ${R}² × ${H} = ${R * R * H}π`), c.t(`Une boule : 4 × π × ${rho}³ ÷ 3 = ${formatQ(ball)}π`, `One ball: 4 × π × ${rho}³ ÷ 3 = ${formatQ(ball)}π`), `${R * R * H} ÷ ${formatQ(ball)} = ${n}`],
    hints: [...hints, c.t("Le volume de métal ne change pas quand on le fond.", "The volume of metal does not change when it is melted.")],
  };
};

/** Prismes : un abreuvoir, une piscine et sa pompe. */
const piscine: Case = (r, d, c) => {
  if (d === 1) {
    let a = 0, b = 0; do { a = r.int(2, 6); b = r.int(2, 6); } while ((a * b) % 2);
    const L = r.int(8, 30), V = (a * b * L) / 2;
    return {
      statement: c.t(`Au marché à bétail de Garoua, un abreuvoir en béton est un prisme : sa section est un triangle rectangle de côtés de l'angle droit ${a} dm et ${b} dm, et l'abreuvoir mesure ${L} dm de long.`, `At the cattle market in Garoua, a concrete drinking trough is a prism: its cross-section is a right triangle with legs ${a} dm and ${b} dm; the trough is ${L} dm long.`),
      question: c.t("Combien de litres d'eau contient-il quand il est plein (1 dm³ = 1 L) ?", "How many litres of water does it hold when full (1 dm³ = 1 L)?"), input: "number",
      spec: num(V, { pit: [[a * b * L, c.t("L'aire d'un triangle rectangle est la moitié du produit des deux côtés.", "The area of a right triangle is half the product of the two legs.")]] }),
      solution: [c.t(`Aire de la section : ${a} × ${b} ÷ 2 = ${(a * b) / 2} dm²`, `Area of the cross-section: ${a} × ${b} ÷ 2 = ${(a * b) / 2} dm²`), `V = ${(a * b) / 2} × ${L} = ${V}`], hints: [c.t("Prisme : aire de la section × longueur.", "Prism: area of the cross-section × length.")],
    };
  }
  let a = 1, b = 2, L = 10, W = 5, P = 0, t = 0;
  for (;;) { a = r.int(1, 2); b = r.int(a + 1, 4); L = r.int(10, 25); W = r.int(4, 12); t = r.int(4, 12); const two2 = (a + b) * L * W; if (two2 % 2 === 0 && (two2 / 2) % t === 0) { P = two2 / 2 / t; break; } }
  const V = ((a + b) * L * W) / 2, side = q((a + b) * L, 2);
  const st = c.t(`Une piscine de Limbé mesure ${W} m de large et ${L} m de long. Sa profondeur passe régulièrement de ${a} m du côté peu profond à ${b} m du côté profond : sa face latérale est un trapèze.`, `A swimming pool in Limbe is ${W} m wide and ${L} m long. Its depth goes evenly from ${a} m at the shallow end to ${b} m at the deep end, so its side face is a trapezium.`);
  const sol = [c.t(`Aire du trapèze : (${a} + ${b}) × ${L} ÷ 2 = ${c.dec(side)} m²`, `Area of the trapezium: (${a} + ${b}) × ${L} ÷ 2 = ${c.dec(side)} m²`), `V = ${c.dec(side)} × ${W} = ${c.n(V)}`];
  const hints = [c.t("C'est un prisme couché : sa section est le trapèze, sa longueur est la largeur de la piscine.", "It is a prism lying on its side: the cross-section is the trapezium, the length is the width of the pool.")];
  if (d === 2) return {
    statement: st, question: c.t("Quel est le volume de la piscine, en m³ ?", "What is the volume of the pool, in m³?"), input: "number",
    spec: num(V, { pit: [[b * L * W, c.t("La piscine n'est pas profonde partout : prends la moyenne des deux profondeurs.", "The pool is not deep everywhere: use the mean of the two depths.")], [(a + b) * L * W, c.t("L'aire du trapèze se divise par 2.", "The area of the trapezium is divided by 2.")]] }), solution: sol, hints,
  };
  return {
    statement: `${st} ${c.t(`Une pompe débite ${P} m³ par heure.`, `A pump delivers ${P} m³ per hour.`)}`,
    question: c.t("Donne le volume de la piscine, en m³, puis le nombre d'heures pour la remplir.", "Give the volume of the pool, in m³, then the number of hours needed to fill it."),
    ...multi([["v", c.t("Volume (m³)", "Volume (m³)"), num(V)], ["h", c.t("Heures", "Hours"), num(t)]]), solution: [...sol, `${c.n(V)} ÷ ${P} = ${t}`], hints,
  };
};

// ── Homothétie ──
/** Théâtre d'ombres : la lampe est le centre, l'ombre est l'image. */
const lampe: Case = (r, d, c) => {
  const k = r.pick([q(2), q(3), q(4), q(5, 2), q(3, 2)]), a = 10 * r.int(2, 6), B = Number(k.mul(q(a)).n), h = r.int(4, 15), s = k.mul(q(h)), kt = formatQ(k);
  const hints = [c.t("Rapport de l'homothétie : distance lampe-mur ÷ distance lampe-figurine. Les longueurs sont multipliées par k.", "Scale factor: lamp-to-wall distance ÷ lamp-to-figurine distance. Lengths are multiplied by k.")];
  if (d === 2) return {
    statement: c.t(`Dans un théâtre d'ombres à Foumban, une lampe O éclaire une figurine en carton posée à ${a} cm de la lampe ; son ombre sur le mur est l'image de la figurine par une homothétie de centre O. La figurine mesure ${h} cm et son ombre ${c.dec(s)} cm.`, `In a shadow play at Foumban, a lamp O lights a cardboard figurine standing ${a} cm from the lamp; its shadow on the wall is the image of the figurine by an enlargement with centre O. The figurine is ${h} cm tall and its shadow is ${c.dec(s)} cm tall.`),
    question: c.t("À quelle distance de la lampe est le mur, en cm ?", "How far from the lamp is the wall, in cm?"), input: "number",
    spec: num(B, { pit: [[q(a * h).div(s), c.t("Le rapport ombre ÷ figurine multiplie la distance, il ne la divise pas.", "The ratio shadow ÷ figurine multiplies the distance, it does not divide it.")]] }),
    solution: [`k = ${c.dec(s)} ÷ ${h} = ${c.dec(k)}`, `${a} × ${c.dec(k)} = ${B}`], hints,
  };
  const st = c.t(`Dans un théâtre d'ombres à Foumban, une lampe O éclaire une figurine en carton posée à ${a} cm de la lampe. Son ombre sur le mur, à ${B} cm de la lampe, est l'image de la figurine par une homothétie de centre O.`, `In a shadow play at Foumban, a lamp O lights a cardboard figurine placed ${a} cm from the lamp. Its shadow on the wall, ${B} cm from the lamp, is the image of the figurine by an enlargement with centre O.`);
  if (d === 1) return {
    statement: `${st} ${c.t(`La figurine mesure ${h} cm de haut.`, `The figurine is ${h} cm tall.`)}`,
    question: c.t("Quelle est la hauteur de l'ombre, en cm ?", "How tall is the shadow, in cm?"), input: "number",
    spec: nq(s, [[q(h * a, B), c.t("Le rapport est à l'envers : l'ombre est plus grande que la figurine.", "The ratio is upside down: the shadow is bigger than the figurine.")], [h + B - a, c.t("Une homothétie multiplie les longueurs, elle n'ajoute rien.", "An enlargement multiplies lengths, it adds nothing.")]]),
    solution: [`k = ${B} ÷ ${a} = ${c.dec(k)}`, `${h} × ${c.dec(k)} = ${c.dec(s)}`], hints,
  };
  const S = 4 * r.int(3, 15), area = k.mul(k).mul(q(S));
  return {
    statement: `${st} ${c.t(`La figurine a une aire de ${S} cm².`, `The figurine has an area of ${S} cm².`)}`,
    question: c.t("Donne le rapport k de l'homothétie et l'aire de l'ombre, en cm².", "Give the scale factor k and the area of the shadow, in cm²."),
    ...multi([["k", "k", nq(k)], ["a", c.t("Aire de l'ombre (cm²)", "Area of the shadow (cm²)"), nq(area, [[k.mul(q(S)), c.t("Une aire est multipliée par k², pas par k.", "An area is multiplied by k², not by k.")]])]]),
    solution: [`k = ${B} ÷ ${a} = ${kt}`, `${S} × (${kt})² = ${c.dec(area)}`], hints: [...hints, c.t("Les aires sont multipliées par k².", "Areas are multiplied by k².")],
  };
};

/** Agrandissement d'une photo : périmètre, aire, rapport retrouvé. */
const photo: Case = (r, d, c) => {
  const [w, h] = r.pick([[9, 13], [10, 15], [13, 18], [10, 12], [15, 20], [12, 18], [8, 10]] as const);
  const hints = [c.t("Agrandissement de rapport k : longueurs × k, aires × k².", "Enlargement with ratio k: lengths × k, areas × k².")];
  if (d < 3) {
    const k = d === 1 ? q(r.int(2, 4)) : r.pick([q(3, 2), q(2), q(5, 2), q(3)]), kt = formatQ(k);
    const st = c.t(`Un studio photo de Bamenda agrandit une photo de ${w} cm sur ${h} cm par une homothétie de rapport ${kt}.`, `A photo studio in Bamenda enlarges a ${w} cm by ${h} cm photo with an enlargement of ratio ${kt}.`);
    if (d === 1) {
      const P = k.mul(q(2 * (w + h)));
      return { statement: st, question: c.t("Quel est le périmètre de la photo agrandie, en cm ?", "What is the perimeter of the enlarged photo, in cm?"), input: "number", spec: nq(P, [[2 * (w + h), c.t("C'est le périmètre de la petite photo : multiplie-le par k.", "That is the perimeter of the small photo: multiply it by k.")], [k.mul(k).mul(q(2 * (w + h))), c.t("Un périmètre est une longueur : il est multiplié par k, pas par k².", "A perimeter is a length: it is multiplied by k, not k².")]]), solution: [c.t(`Petite photo : 2 × (${w} + ${h}) = ${2 * (w + h)} cm`, `Small photo: 2 × (${w} + ${h}) = ${2 * (w + h)} cm`), `${2 * (w + h)} × ${kt} = ${c.dec(P)}`], hints };
    }
    const A = k.mul(k).mul(q(w * h));
    return { statement: st, question: c.t("Quelle est l'aire de la photo agrandie, en cm² ?", "What is the area of the enlarged photo, in cm²?"), input: "number", spec: nq(A, [[k.mul(q(w * h)), c.t("Une aire est multipliée par k², pas par k.", "An area is multiplied by k², not by k.")]]), solution: [c.t(`Petite photo : ${w} × ${h} = ${w * h} cm²`, `Small photo: ${w} × ${h} = ${w * h} cm²`), `${w * h} × (${kt})² = ${c.dec(A)}`], hints };
  }
  const k = r.int(2, 5), A = k * k * w * h;
  return {
    statement: c.t(`Un studio photo de Bamenda fait une copie agrandie d'une photo de ${w} cm de large et ${h} cm de haut. La copie agrandie a une aire de ${c.n(A)} cm².`, `A photo studio in Bamenda makes an enlarged copy of a photo ${w} cm wide and ${h} cm high. The enlarged copy has an area of ${c.n(A)} cm².`),
    question: c.t("Trouve le rapport k de l'agrandissement et la largeur de la copie, en cm.", "Find the ratio k of the enlargement and the width of the copy, in cm."),
    ...multi([["k", "k", num(k, { pit: [[k * k, c.t("Ce rapport des aires vaut k² : prends sa racine carrée.", "This ratio of areas is k²: take its square root.")]] })], ["l", c.t("Largeur (cm)", "Width (cm)"), num(k * w)]]),
    solution: [`${c.n(A)} ÷ ${w * h} = ${k * k}`, `k² = ${k * k}, k = ${k}`, `${w} × ${k} = ${k * w}`], hints,
  };
};

/** Plan quadrillé d'une ville : retrouver le rapport ou le centre. */
const plan: Case = (r, d, c) => {
  const hints = [c.t("Le vecteur OA′ vaut k fois le vecteur OA.", "Vector OA′ is k times vector OA.")];
  if (d < 3) {
    for (;;) {
      const [ox, oy] = d === 1 ? [0, 0] : [r.int(-3, 3), r.int(-3, 3)], k = d === 1 ? q(r.pick([2, 3, -1, -2, -3])) : r.pick([q(1, 2), q(-1, 2), q(3, 2), q(-2), q(3), q(-3, 2)]);
      const u = d === 1 ? r.nz(-3, 3) : 2 * r.nz(-2, 2), v = d === 1 ? r.nz(-3, 3) : 2 * r.int(-2, 2), ax = ox + u, ay = oy + v, X = ox + Number(k.mul(q(u)).n), Y = oy + Number(k.mul(q(v)).n);
      if (Math.abs(X) > 9 || Math.abs(Y) > 9) continue;
      return {
        statement: c.t(`Sur le plan quadrillé de Bertoua, l'homothétie de centre O${V2(ox, oy)} envoie le point d'eau A${V2(ax, ay)} sur la fontaine A′${V2(X, Y)}.`, `On the grid map of Bertoua, the enlargement with centre O${V2(ox, oy)} sends the water point A${V2(ax, ay)} to the fountain A′${V2(X, Y)}.`),
        question: c.t("Quel est le rapport k de cette homothétie ?", "What is the scale factor k of this enlargement?"), input: "number",
        spec: nq(k, [[k.neg(), c.t("Regarde si A′ est du même côté de O que A ou de l'autre côté.", "Check whether A′ is on the same side of O as A or on the other side.")], [q(1).div(k), c.t("Le rapport est à l'envers : c'est OA′ ÷ OA.", "The ratio is upside down: it is OA′ ÷ OA.")]]),
        solution: [c.t(`Vecteur OA = ${V2(u, v)} ; vecteur OA′ = ${V2(X - ox, Y - oy)}`, `Vector OA = ${V2(u, v)}; vector OA′ = ${V2(X - ox, Y - oy)}`), `k = ${z(X - ox)} ÷ ${pz(u)} = ${formatQ(k)}`], hints,
      };
    }
  }
  for (;;) {
    const ox = r.int(-4, 4), oy = r.int(-4, 4), k = r.pick([2, 3, -1, -2]), ax = r.int(-4, 4), ay = r.int(-4, 4), X = ox + k * (ax - ox), Y = oy + k * (ay - oy);
    if ((ax === ox && ay === oy) || Math.abs(X) > 12 || Math.abs(Y) > 12) continue;
    return {
      statement: c.t(`Sur le plan quadrillé de Bertoua, une homothétie de rapport ${z(k)}, de centre Ω inconnu, envoie le point d'eau A${V2(ax, ay)} sur la fontaine A′${V2(X, Y)}.`, `On the grid map of Bertoua, an enlargement with ratio ${z(k)} and an unknown centre Ω sends the water point A${V2(ax, ay)} to the fountain A′${V2(X, Y)}.`),
      question: c.t("Trouve les coordonnées du centre Ω.", "Find the coordinates of the centre Ω."),
      ...multi([["x", "x", num(ox, { pit: [[q(ax + X, 2), c.t("Ω n'est pas le milieu de [AA′], sauf pour le rapport −1.", "Ω is not the midpoint of AA′, unless the ratio is −1.")]] })], ["y", "y", num(oy)]]),
      solution: [c.t(`ΩA′ = ${z(k)} ΩA donne x′ − x_Ω = ${z(k)}(x − x_Ω).`, `ΩA′ = ${z(k)} ΩA gives x′ − x_Ω = ${z(k)}(x − x_Ω).`), `x_Ω = (${z(X)} − ${pz(k)} × ${pz(ax)}) ÷ (1 − ${pz(k)}) = ${z(ox)}`, `y_Ω = (${z(Y)} − ${pz(k)} × ${pz(ay)}) ÷ (1 − ${pz(k)}) = ${z(oy)}`], hints,
    };
  }
};

/** Une route droite : le rapport, positif ou négatif, se lit sur les distances. */
const route: Case = (r, d, c) => {
  const head = c.t("Sur une route droite, le carrefour O, la boutique A et l'école A′ sont tels que A′ est l'image de A par l'homothétie de centre O et de rapport k.", "On a straight road, the junction O, the shop A and the school A′ are such that A′ is the image of A by the enlargement with centre O and ratio k.");
  const lab = (x: Q) => `k = ${formatQ(x)}`;
  const pos = c.t("Même côté : k est positif.", "Same side: k is positive."), neg = c.t("De part et d'autre : k est négatif.", "Opposite sides: k is negative.");
  for (;;) {
    const [a, b] = two(r, () => 10 * r.int(2, 12));
    let st: string, k: Q, sol: string[], third: [string, string];
    if (d < 3) {
      const same = d === 1;
      k = q(same ? b : -b, a);
      st = `${head} ${c.t(`OA = ${a} m et OA′ = ${b} m, et A et A′ sont ${same ? "du même côté de O" : "de part et d'autre de O"}.`, `OA = ${a} m and OA′ = ${b} m, and A and A′ are ${same ? "on the same side of O" : "on opposite sides of O"}.`)}`;
      sol = [`|k| = OA′ ÷ OA = ${b} ÷ ${a}`, same ? pos : neg, lab(k)];
      third = [lab(q(-a, b)), c.t("Le rapport est à l'envers et le signe est faux.", "The ratio is upside down and the sign is wrong.")];
      if (!same) third = [lab(q(a, b)), c.t("Le rapport est à l'envers et le signe est faux.", "The ratio is upside down and the sign is wrong.")];
    } else {
      const beyond = r.pick([true, false]), A = Math.min(a, b), m = beyond ? Math.max(a, b) : Math.max(a, b) + 10 * r.int(1, 3), OAp = beyond ? A + m : m - A;
      if (OAp === A) continue;
      k = q(beyond ? OAp : -OAp, A);
      st = `${head} ${c.t(`OA = ${A} m et AA′ = ${m} m, et A′ est ${beyond ? "au-delà de A, sur la demi-droite [OA)" : "de l'autre côté de O"}.`, `OA = ${A} m and AA′ = ${m} m, and A′ lies ${beyond ? "beyond A, on the ray from O through A" : "on the other side of O"}.`)}`;
      sol = [`OA′ = ${beyond ? `${A} + ${m}` : `${m} − ${A}`} = ${OAp}`, beyond ? pos : neg, lab(k)];
      third = [lab(q(beyond ? m : -m, A)), c.t("AA′ n'est pas OA′ : calcule d'abord OA′.", "AA′ is not OA′: work out OA′ first.")];
    }
    return {
      statement: st, question: c.t("Quelle est la valeur de k ?", "What is the value of k?"),
      ...choice(r, lab(k), [[lab(k.neg()), c.t("Regarde de quel côté de O se trouve A′.", "Check which side of O the point A′ is on.")], [lab(q(1).div(k)), c.t("Le rapport est OA′ ÷ OA, pas OA ÷ OA′.", "The ratio is OA′ ÷ OA, not OA ÷ OA′.")], third]),
      solution: sol, hints: [c.t("|k| = OA′ ÷ OA ; k < 0 quand A et A′ sont de part et d'autre de O.", "|k| = OA′ ÷ OA; k < 0 when A and A′ are on opposite sides of O.")],
    };
  }
};

// ── Droites remarquables ──
const tri = (r: Parameters<typeof silo>[0]) => { let x = 0, y = 0, w = 0; do { x = r.int(3, 12); y = r.int(3, 12); w = r.int(3, 12); } while (x + y <= w || x + w <= y || y + w <= x); return [x, y, w] as const; };
/** Ferme de toit : la poutre qui joint deux milieux. */
const charpente: Case = (r, d, c) => {
  const hints = [c.t("Droite des milieux : le segment qui joint deux milieux mesure la moitié du troisième côté.", "Midpoint theorem: the segment joining two midpoints is half the third side.")];
  if (d === 3) {
    const p = r.int(20, 60), S = 4 * r.int(10, 60);
    return {
      statement: c.t(`Un charpentier de Bafoussam fabrique une ferme de toit triangulaire ABC de périmètre ${p} dm et d'aire ${S} dm². Des poutres relient les milieux M de [AB], N de [AC] et P de [BC].`, `A carpenter in Bafoussam builds a triangle-shaped roof frame ABC with a perimeter of ${p} dm and an area of ${S} dm². Beams join the midpoints M of [AB], N of [AC] and P of [BC].`),
      question: c.t("Donne le périmètre et l'aire du triangle MNP.", "Give the perimeter and the area of triangle MNP."),
      ...multi([["p", c.t("Périmètre (dm)", "Perimeter (dm)"), nq(q(p, 2))], ["a", c.t("Aire (dm²)", "Area (dm²)"), num(S / 4, { pit: [[S / 2, c.t("Les côtés sont divisés par 2, donc l'aire par 4.", "The sides are halved, so the area is divided by 4.")]] })]]),
      solution: [c.t("Chaque côté de MNP mesure la moitié d'un côté de ABC.", "Each side of MNP is half a side of ABC."), `${p} ÷ 2 = ${c.dec(q(p, 2))}`, c.t(`ABC est partagé en 4 triangles égaux : ${S} ÷ 4 = ${S / 4}`, `ABC is cut into 4 equal triangles: ${S} ÷ 4 = ${S / 4}`)], hints,
    };
  }
  const [x, y, w] = tri(r);
  const st = c.t(`Un charpentier de Bafoussam fabrique une ferme de toit triangulaire ABC avec AB = ${2 * x} dm, AC = ${2 * y} dm et BC = ${2 * w} dm. Une poutre [MN] relie le milieu M de [AB] au milieu N de [AC].`, `A carpenter in Bafoussam builds a triangle-shaped roof frame ABC with AB = ${2 * x} dm, AC = ${2 * y} dm and BC = ${2 * w} dm. A beam [MN] joins the midpoint M of [AB] to the midpoint N of [AC].`);
  if (d === 1) return {
    statement: st, question: c.t("Quel est le périmètre du triangle AMN, en dm ?", "What is the perimeter of triangle AMN, in dm?"), input: "number",
    spec: num(x + y + w, { pit: [[2 * (x + y + w), c.t("C'est le périmètre de ABC : chaque côté de AMN en est la moitié.", "That is the perimeter of ABC: each side of AMN is half of one.")], [x + y + 2 * w, c.t("MN n'est pas BC : MN = BC ÷ 2.", "MN is not BC: MN = BC ÷ 2.")]] }),
    solution: [`AM = ${x}, AN = ${y}, MN = ${2 * w} ÷ 2 = ${w}`, `${x} + ${y} + ${w} = ${x + y + w}`], hints,
  };
  return {
    statement: st, question: c.t("Quel est le périmètre du trapèze MNCB, en dm ?", "What is the perimeter of the trapezium MNCB, in dm?"), input: "number",
    spec: num(x + y + 3 * w, { pit: [[x + y + 4 * w, c.t("MN mesure la moitié de BC.", "MN is half of BC.")], [2 * (x + y + w), c.t("C'est le périmètre du grand triangle.", "That is the perimeter of the large triangle.")]] }),
    solution: [`MB = ${x}, NC = ${y}, MN = ${w}`, `${x} + ${2 * w} + ${y} + ${w} = ${x + y + 3 * w}`], hints,
  };
};

/** Une enseigne en métal tient en équilibre sur son centre de gravité. */
const enseigne: Case = (r, d, c) => {
  const hints = [c.t("G est aux deux tiers de chaque médiane en partant du sommet.", "G is two thirds of the way along each median from the vertex.")];
  if (d === 3) {
    for (;;) {
      const P = [0, 1, 2].map(() => [r.int(-6, 8), r.int(-5, 7)] as const), sx = P.reduce((s, p) => s + p[0], 0), sy = P.reduce((s, p) => s + p[1], 0);
      if (sx % 3 || sy % 3 || new Set(P.map((p) => p.join())).size < 3 || (P[1]![0] - P[0]![0]) * (P[2]![1] - P[0]![1]) === (P[2]![0] - P[0]![0]) * (P[1]![1] - P[0]![1])) continue;
      const [A, B, C] = P as [readonly [number, number], readonly [number, number], readonly [number, number]];
      return {
        statement: c.t(`Un soudeur de Garoua découpe une enseigne triangulaire ABC en métal, dessinée sur un quadrillage : A${V2(...A)}, B${V2(...B)} et C${V2(...C)}.`, `A welder in Garoua cuts a triangle-shaped metal sign ABC, drawn on a grid with A${V2(...A)}, B${V2(...B)} and C${V2(...C)}.`),
        question: c.t("Trouve les coordonnées de son centre de gravité G.", "Find the coordinates of its centre of gravity G."),
        ...multi([["x", "x", num(sx / 3, { pit: [[q(sx, 2), c.t("On divise la somme par 3, le nombre de sommets.", "Divide the sum by 3, the number of vertices.")]] })], ["y", "y", num(sy / 3)]]),
        solution: [`x = (${z(A[0])} + ${pz(B[0])} + ${pz(C[0])}) ÷ 3 = ${z(sx / 3)}`, `y = (${z(A[1])} + ${pz(B[1])} + ${pz(C[1])}) ÷ 3 = ${z(sy / 3)}`], hints: [c.t("Les coordonnées de G sont les moyennes de celles des trois sommets.", "The coordinates of G are the means of those of the three vertices.")],
      };
    }
  }
  const g = r.int(2, 15), head = c.t("Un soudeur de Garoua découpe une enseigne triangulaire ABC en métal ; elle tient en équilibre sur son centre de gravité G. I est le milieu de [BC] et", "A welder in Garoua cuts a triangle-shaped metal sign ABC; it balances on its centre of gravity G. I is the midpoint of [BC] and");
  if (d === 1) return {
    statement: `${head} GI = ${g} cm.`, question: c.t("Quelle est la longueur de la médiane AI, en cm ?", "What is the length of the median AI, in cm?"), input: "number",
    spec: num(3 * g, { pit: [[2 * g, c.t("GI est le tiers de la médiane, pas la moitié.", "GI is one third of the median, not one half.")]] }),
    solution: [c.t("GI est le tiers de AI.", "GI is one third of AI."), `AI = 3 × ${g} = ${3 * g}`], hints,
  };
  return {
    statement: `${head} AG = ${2 * g} cm.`, question: c.t("Trouve GI et la médiane AI, en cm.", "Find GI and the median AI, in cm."),
    ...multi([["g", "GI", num(g, { pit: [[2 * g, c.t("G n'est pas au milieu de [AI].", "G is not the midpoint of AI.")]] })], ["a", "AI", num(3 * g)]]),
    solution: [`GI = ${2 * g} ÷ 2 = ${g}`, `AI = ${2 * g} + ${g} = ${3 * g}`], hints,
  };
};

/** Un puits à égale distance de trois villages : le centre du cercle circonscrit. */
const puits: Case = (r, d, c) => {
  const head = c.t("Trois villages A, B et C près de Kumba veulent partager un puits W, à la même distance des trois villages.", "Three villages A, B and C near Kumba want to share one well W, at the same distance from all three villages.");
  const hints = [c.t("Un point à égale distance de A et de B est sur la médiatrice de [AB].", "A point at the same distance from A and B lies on the perpendicular bisector of [AB].")];
  if (d === 1) {
    const [x, y, w] = tri(r);
    return {
      statement: `${head} ${c.t(`AB = ${x} km, BC = ${y} km et CA = ${w} km.`, `AB = ${x} km, BC = ${y} km and CA = ${w} km.`)}`, question: c.t("Où faut-il creuser le puits ?", "Where must the well be dug?"),
      ...choice(r, c.t("Au point de rencontre des médiatrices des côtés du triangle ABC", "Where the perpendicular bisectors of the sides of triangle ABC meet"), [
        [c.t("Au point de rencontre des médianes du triangle ABC", "Where the medians of triangle ABC meet"), c.t("C'est le centre de gravité : il n'est pas à la même distance des sommets en général.", "That is the centroid: it is not the same distance from the vertices in general.")],
        [c.t("Au point de rencontre des bissectrices du triangle ABC", "Where the angle bisectors of triangle ABC meet"), c.t("Ce point est à égale distance des côtés, pas des sommets.", "That point is the same distance from the sides, not from the vertices.")],
        [c.t("Au point de rencontre des hauteurs du triangle ABC", "Where the altitudes of triangle ABC meet"), c.t("L'orthocentre n'est pas à égale distance des sommets en général.", "The orthocentre is not the same distance from the vertices in general.")],
      ]),
      solution: [c.t("W doit être sur les médiatrices de [AB], [BC] et [CA].", "W must lie on the perpendicular bisectors of [AB], [BC] and [CA]."), c.t("C'est le centre du cercle circonscrit à ABC.", "It is the centre of the circle through A, B and C.")], hints,
    };
  }
  const [a0, b0, h0] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]] as const), k = r.int(1, 3), a = a0 * k, b = b0 * k, h = h0 * k, sw = r.pick([true, false]), CA = sw ? b : a, CB = sw ? a : b;
  const why = c.t("Dans un triangle rectangle, le centre du cercle circonscrit est le milieu de l'hypoténuse.", "In a right triangle, the centre of the circle through the vertices is the midpoint of the hypotenuse.");
  if (d === 2) return {
    statement: `${head} ${c.t(`Les routes [CA] et [CB] sont perpendiculaires, avec CA = ${CA} km et CB = ${CB} km.`, `The roads [CA] and [CB] are perpendicular, with CA = ${CA} km and CB = ${CB} km.`)}`,
    question: c.t("À quelle distance de chaque village est le puits, en km ?", "How far is the well from each village, in km?"), input: "number",
    spec: nq(q(h, 2), [[h, c.t("C'est l'hypoténuse entière : le puits est en son milieu.", "That is the whole hypotenuse: the well is at its midpoint.")], [q(a + b, 2), c.t("Calcule d'abord l'hypoténuse avec Pythagore.", "Work out the hypotenuse with Pythagoras first.")]]),
    solution: [why, `AB = √(${CA}² + ${CB}²) = ${h}`, `${h} ÷ 2 = ${c.dec(q(h, 2))}`], hints: [...hints, why],
  };
  return {
    statement: `${head} ${c.t(`Les routes [CA] et [CB] sont perpendiculaires, CA = ${CA} km, et le puits se trouve à ${c.dec(q(h, 2))} km de chaque village.`, `The roads [CA] and [CB] are perpendicular, CA = ${CA} km, and the well turns out to be ${c.dec(q(h, 2))} km from each village.`)}`,
    question: c.t("Trouve AB et CB, en km.", "Find AB and CB, in km."),
    ...multi([["ab", "AB", num(h, { pit: [[q(h, 2), c.t("Le puits est au milieu de [AB] : AB vaut le double.", "The well is at the midpoint of AB: AB is twice that distance.")]] })], ["cb", "CB", num(CB)]]),
    solution: [why, `AB = 2 × ${c.dec(q(h, 2))} = ${h}`, `CB = √(${h}² − ${CA}²) = ${CB}`], hints: [...hints, why],
  };
};

/** Une table ronde qui touche les trois murs : le centre du cercle inscrit. */
const tableRonde: Case = (r, d, c) => {
  let a = 0, b = 0; do { a = 2 * r.int(15, 45); b = 2 * r.int(15, 45); } while (a + b >= 160 || a === b);
  const C = 180 - a - b, BIC = 180 - (b + C) / 2;
  const st = c.t(`Une table ronde doit toucher les trois murs droits d'une salle triangulaire ABC à Dschang : son centre I est à la même distance des trois murs. L'angle BAC mesure ${a}° et l'angle ABC ${b}°.`, `A round table must touch the three straight walls of a triangle-shaped hall ABC in Dschang, so its centre I is the same distance from the three walls. Angle BAC = ${a}° and angle ABC = ${b}°.`);
  const hints = [c.t("Un point à égale distance des deux côtés d'un angle est sur sa bissectrice.", "A point at the same distance from the two sides of an angle lies on its bisector.")];
  if (d === 1) return {
    statement: st, question: c.t("Quelles droites du triangle se coupent en I ?", "Which lines of the triangle meet at I?"),
    ...choice(r, c.t("Les bissectrices des angles", "The angle bisectors"), [
      [c.t("Les médiatrices des côtés", "The perpendicular bisectors of the sides"), c.t("Elles donnent un point à égale distance des sommets, pas des murs.", "They give a point at the same distance from the vertices, not from the walls.")],
      [c.t("Les médianes", "The medians"), c.t("Elles se coupent au centre de gravité.", "They meet at the centroid.")],
      [c.t("Les hauteurs", "The altitudes"), c.t("Elles se coupent à l'orthocentre.", "They meet at the orthocentre.")],
    ]),
    solution: [c.t("I est à égale distance des côtés de chaque angle : il est sur les trois bissectrices.", "I is the same distance from the sides of each angle: it lies on all three bisectors."), c.t("I est le centre du cercle inscrit.", "I is the centre of the inscribed circle.")], hints,
  };
  if (d === 2) return {
    statement: st, question: c.t("Combien mesure l'angle ICB, en degrés ?", "What is angle ICB, in degrees?"), input: "number",
    spec: num(C / 2, { pit: [[C, c.t("(CI) est la bissectrice : elle coupe l'angle C en deux.", "CI is the bisector: it cuts angle C in half.")], [b / 2, c.t("Tu as pris la moitié de l'angle B au lieu de C.", "You took half of angle B instead of C.")]] }),
    solution: [`ACB = 180 − ${a} − ${b} = ${C}`, `ICB = ${C} ÷ 2 = ${C / 2}`], hints,
  };
  return {
    statement: st, question: c.t("Trouve l'angle ACB et l'angle BIC, en degrés.", "Find angle ACB and angle BIC, in degrees."),
    ...multi([["c", "ACB", num(C)], ["i", "BIC", num(BIC, { pit: [[180 - b - C, c.t("Dans le triangle BIC, les angles en B et C sont des moitiés.", "In triangle BIC, the angles at B and C are halves.")]] })]]),
    solution: [`ACB = 180 − ${a} − ${b} = ${C}`, `IBC = ${b / 2} ; ICB = ${C / 2}`, `BIC = 180 − ${b / 2} − ${C / 2} = ${BIC}`], hints,
  };
};

// ── Positions dans l'espace ──
/** Halle de marché en prisme : piliers parallèles, sécants, non coplanaires. */
const halle: Case = (r, d, c) => {
  const n = r.int(3, 10);
  const st = c.t(`La halle du marché de Bertoua est un prisme droit dont les bases sont des polygones réguliers à ${n} côtés : ses ${n} piliers verticaux sont les arêtes latérales, les autres arêtes sont des poutres.`, `The market hall of Bertoua is a right prism whose bases are regular polygons with ${n} sides: its ${n} vertical pillars are the lateral edges, and the other edges are beams.`);
  const hints = [c.t("Deux droites non coplanaires ne se coupent pas et ne sont pas parallèles.", "Two skew lines do not meet and are not parallel.")];
  const sol = [c.t(`Le prisme a ${3 * n} arêtes : ${n} piliers et ${2 * n} poutres.`, `The prism has ${3 * n} edges: ${n} pillars and ${2 * n} beams.`), c.t(`Parallèles à un pilier : les ${n - 1} autres piliers.`, `Parallel to a pillar: the ${n - 1} other pillars.`), c.t("Sécantes : les 2 poutres du bas et les 2 du haut qui touchent ce pilier.", "Meeting it: the 2 bottom beams and the 2 top beams that touch this pillar."), c.t(`Non coplanaires : ${2 * n} − 4 = ${2 * n - 4} poutres.`, `Skew: ${2 * n} − 4 = ${2 * n - 4} beams.`)];
  if (d === 1) return { statement: st, question: c.t("En dehors du pilier lui-même, combien d'arêtes de la halle sont parallèles à un pilier ?", "Apart from the pillar itself, how many edges of the hall are parallel to one pillar?"), input: "number", spec: num(n - 1, { pit: [[n, c.t("Le pilier lui-même ne compte pas.", "The pillar itself does not count.")]] }), solution: sol.slice(0, 2), hints };
  if (d === 2) return { statement: st, question: c.t("Combien d'arêtes de la halle sont sur des droites non coplanaires avec un pilier (ni parallèles, ni sécantes) ?", "How many edges of the hall lie on lines that are skew to one pillar (neither parallel nor meeting it)?"), input: "number", spec: num(2 * n - 4, { pit: [[2 * n, c.t("Quatre poutres touchent le pilier : elles sont sécantes.", "Four beams touch the pillar: they meet it.")]] }), solution: sol, hints };
  return { statement: st, question: c.t("Pour un pilier, combien d'autres arêtes lui sont parallèles, sécantes et non coplanaires ?", "For one pillar, how many of the other edges are parallel to it, meet it, and are skew to it?"), ...multi([["p", c.t("Parallèles", "Parallel"), num(n - 1)], ["s", c.t("Sécantes", "Meeting"), num(4)], ["n", c.t("Non coplanaires", "Skew"), num(2 * n - 4)]]), solution: sol, hints };
};

/** Le mât du drapeau est perpendiculaire au sol : Pythagore dans l'espace. */
const drapeau: Case = (r, d, c) => {
  if (d === 1) {
    const x = r.int(2, 9), y = r.int(2, 9);
    return {
      statement: c.t(`Dans la cour du lycée d'Ebolowa, un mât [PH] est planté verticalement dans le sol plat, H étant son pied. A et B sont deux points du sol, avec HA = ${x} m et HB = ${y} m, et H, A, B ne sont pas alignés.`, `In the school yard of Ebolowa, a flagpole [PH] stands vertically on the flat ground, H being its foot. A and B are two points of the ground, with HA = ${x} m and HB = ${y} m, and H, A, B are not on one line.`),
      question: c.t("Quelle affirmation est vraie ?", "Which statement is true?"),
      ...choice(r, c.t("(PH) est perpendiculaire à (HA) et à (HB)", "(PH) is perpendicular to (HA) and to (HB)"), [
        [c.t("(PH) est perpendiculaire à (HA) seulement", "(PH) is perpendicular to (HA) only"), c.t("Une droite perpendiculaire à un plan est perpendiculaire à toutes les droites de ce plan qui passent par son pied.", "A line perpendicular to a plane is perpendicular to every line of the plane through its foot.")],
        [c.t("(PH) est parallèle à (AB)", "(PH) is parallel to (AB)"), c.t("(AB) est dans le sol, alors que (PH) le traverse.", "AB lies in the ground, while PH goes through it.")],
        [c.t("(PH) est perpendiculaire à (PA)", "(PH) is perpendicular to (PA)"), c.t("(PA) monte en biais depuis le sol : l'angle droit est en H.", "PA rises at a slant from the ground: the right angle is at H.")],
      ]),
      solution: [c.t("(PH) est perpendiculaire au plan du sol.", "PH is perpendicular to the plane of the ground."), c.t("Elle est donc perpendiculaire à toute droite du sol passant par H, comme (HA) et (HB).", "So it is perpendicular to every line of the ground through H, such as (HA) and (HB).")],
      hints: [c.t("Le mât est vertical : il fait un angle droit avec tout le sol.", "The pole is vertical: it makes a right angle with the whole ground.")],
    };
  }
  if (d === 2) {
    const [a, b, h] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15]] as const);
    return {
      statement: c.t(`Dans la cour du lycée d'Ebolowa, un mât vertical mesure ${a} m de haut. Une corde va de son sommet P à un piquet A planté dans le sol plat, à ${b} m du pied H.`, `In the school yard of Ebolowa, a vertical flagpole is ${a} m tall. A rope goes from its top P to a peg A on the flat ground, ${b} m from the foot H.`),
      question: c.t("Quelle est la longueur de la corde, en m ?", "How long is the rope, in m?"), input: "number",
      spec: num(h, { pit: [[a + b, c.t("Les longueurs ne s'additionnent pas : le triangle PHA est rectangle en H.", "The lengths do not add up: triangle PHA has a right angle at H.")]] }),
      solution: [c.t("(PH) est perpendiculaire au sol, donc à (HA) : PHA est rectangle en H.", "PH is perpendicular to the ground, so to HA: PHA has a right angle at H."), `PA = √(${a}² + ${b}²) = ${h}`], hints: [c.t("Trouve l'angle droit, puis utilise Pythagore.", "Find the right angle, then use Pythagoras.")],
    };
  }
  const quad = r.pick([[2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9], [6, 6, 7, 11], [2, 10, 11, 15], [3, 4, 12, 13], [4, 8, 8, 12], [6, 10, 15, 19]] as const);
  const [a, b, h] = r.shuffle(quad.slice(0, 3)) as [number, number, number], g = quad[3];
  return {
    statement: c.t(`Une réserve du lycée d'Ebolowa est un pavé droit ABCDEFGH : le sol ABCD mesure ${a} m sur ${b} m et la pièce a ${h} m de haut, avec E, F, G, H au-dessus de A, B, C, D.`, `A storeroom at the school of Ebolowa is a cuboid ABCDEFGH: the floor ABCD is ${a} m by ${b} m and the room is ${h} m high, with E, F, G, H above A, B, C, D.`),
    question: c.t("Donne AC² (le carré de la diagonale du sol) et la longueur AG de la plus longue barre droite qui tient d'un coin du sol au coin opposé du plafond.", "Give AC² (the square of the floor diagonal) and the length AG of the longest straight pole that fits from a floor corner to the opposite ceiling corner."),
    ...multi([["c", "AC²", num(a * a + b * b)], ["g", "AG", num(g, { pit: [[a + b + h, c.t("On utilise Pythagore deux fois, on n'additionne pas les longueurs.", "Use Pythagoras twice; do not add the lengths.")]] })]]),
    solution: [`AC² = ${a}² + ${b}² = ${a * a + b * b}`, c.t("(CG) est perpendiculaire au sol, donc ACG est rectangle en C.", "CG is perpendicular to the floor, so ACG has a right angle at C."), `AG = √(${a * a + b * b} + ${h}²) = ${g}`], hints: [c.t("Calcule d'abord la diagonale du sol, puis utilise le triangle ACG.", "Work out the floor diagonal first, then use triangle ACG.")],
  };
};

type P3 = readonly [number, number, number];
const sub3 = (u: P3, v: P3): P3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const dot3 = (u: P3, v: P3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const cross3 = (u: P3, v: P3): P3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const nul3 = (u: P3) => u[0] === 0 && u[1] === 0 && u[2] === 0;

/** Le toit d'une case : la pyramide SABCD. */
const toit: Case = (r, d, c) => {
  const P: Record<string, P3> = { A: [0, 0, 0], B: [2, 0, 0], C: [2, 2, 0], D: [0, 2, 0], S: [1, 1, 2] };
  const at = (s: string, i: number) => P[s[i]!]!;
  const st = c.t("Le toit d'une case à Mbalmayo est une pyramide SABCD : sa base ABCD est un carré et son sommet S est juste au-dessus du centre du carré.", "The roof of a hut in Mbalmayo is a pyramid SABCD: its base ABCD is a square and its top S is right above the centre of the square.");
  if (d < 3) {
    const pool = d === 1 ? ["AB", "BC", "CD", "DA", "SA", "SB", "SC", "SD"] : ["AB", "BC", "CD", "DA", "SA", "SB", "SC", "SD", "AC", "BD"];
    let l = "", m = "", k = 0;
    for (;;) {
      [l, m] = r.shuffle(pool).slice(0, 2) as [string, string];
      const u = sub3(at(l, 1), at(l, 0)), v = sub3(at(m, 1), at(m, 0));
      k = nul3(cross3(u, v)) ? 0 : dot3(cross3(u, v), sub3(at(m, 0), at(l, 0))) === 0 ? 1 : 2;
      if (d === 1 || k !== 1 || r.int(0, 2) === 0) break;
    }
    const labs = [c.t("Elles sont parallèles", "They are parallel"), c.t("Elles sont sécantes", "They meet at one point"), c.t("Elles sont non coplanaires", "They are skew (not in one plane)")];
    const whys = [c.t("Des droites parallèles ont la même direction.", "Parallel lines have the same direction."), c.t("Des droites sécantes ont un point commun.", "Meeting lines have a common point."), c.t("Ces droites ne sont pas dans un même plan.", "These lines do not lie in one plane.")];
    const reason = k === 0 ? c.t(`(${l}) et (${m}) sont deux côtés opposés du carré ABCD.`, `(${l}) and (${m}) are opposite sides of the square ABCD.`)
      : k === 1 ? c.t(`(${l}) et (${m}) sont dans un même plan et ne sont pas parallèles.`, `(${l}) and (${m}) lie in one plane and are not parallel.`)
      : c.t(`Aucun plan ne contient à la fois (${l}) et (${m}) : l'une traverse le plan de l'autre sans la rencontrer.`, `No plane contains both (${l}) and (${m}): one goes through the plane of the other without meeting it.`);
    return {
      statement: st, question: c.t(`Quelle est la position relative des droites (${l}) et (${m}) ?`, `What is the relative position of the lines (${l}) and (${m})?`),
      ...choice(r, labs[k]!, labs.flatMap((x, i) => (i === k ? [] : [[x, whys[i]!] as [string, string]]))), solution: [reason, labs[k]!],
      hints: [c.t("Deux droites parallèles ou sécantes sont dans un même plan ; sinon elles sont non coplanaires.", "Parallel or meeting lines lie in one plane; otherwise they are skew.")],
    };
  }
  const lines = ["AB", "BC", "CD", "DA", "SA", "SB", "SC", "SD", "AC", "BD"], planes = ["SAB", "SBC", "SCD", "SDA", "ABC", "SAC", "SBD"];
  const l = r.pick(lines), p = r.pick(planes), u = sub3(at(l, 1), at(l, 0)), nrm = cross3(sub3(at(p, 1), at(p, 0)), sub3(at(p, 2), at(p, 0)));
  const k = dot3(u, nrm) !== 0 ? 1 : dot3(sub3(at(l, 0), at(p, 0)), nrm) === 0 ? 2 : 0;
  const pn = p === "ABC" ? "ABCD" : p;
  const labs = [c.t("Elle est parallèle au plan", "It is parallel to the plane"), c.t("Elle coupe le plan en un point", "It meets the plane at one point"), c.t("Elle est contenue dans le plan", "It lies in the plane")];
  const reason = k === 2 ? c.t(`Les deux points qui nomment (${l}) sont dans le plan (${pn}).`, `Both points naming (${l}) are in the plane (${pn}).`)
    : k === 0 ? c.t(`(${l}) est parallèle à une droite du plan (${pn}) sans être dedans.`, `(${l}) is parallel to a line of the plane (${pn}) without lying in it.`)
    : c.t(`(${l}) traverse le plan (${pn}) en un seul point.`, `(${l}) goes through the plane (${pn}) at a single point.`);
  return {
    statement: st, question: c.t(`Quelle est la position de la droite (${l}) par rapport au plan (${pn}) ?`, `What is the position of the line (${l}) relative to the plane (${pn})?`),
    ...choice(r, labs[k]!, labs.flatMap((x, i) => (i === k ? [] : [[x, c.t("Regarde si la droite a 0, 1 ou tous ses points dans le plan.", "Check whether the line has 0, 1 or all of its points in the plane.")] as [string, string]]))),
    solution: [reason, labs[k]!], hints: [c.t("Une droite parallèle à une droite d'un plan est parallèle à ce plan ou contenue dedans.", "A line parallel to a line of a plane is parallel to the plane or lies in it.")],
  };
};

/** Maquette de cube en fil de fer : l'angle entre deux droites de l'espace. */
const cubeFil: Case = (r, d, c) => {
  const P: Record<string, P3> = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };
  const EDG = ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE", "AE", "BF", "CG", "DH"], DIA = ["AC", "BD", "EG", "FH", "AF", "BE", "CH", "DG", "AH", "DE", "BG", "CF"];
  let l = "", m = "";
  do { l = r.pick(d === 3 ? DIA : EDG); m = r.pick(d === 1 ? EDG : DIA); } while (l === m);
  const u = sub3(P[l[1]!]!, P[l[0]!]!), v = sub3(P[m[1]!]!, P[m[0]!]!), dt = dot3(u, v), c2 = (4 * dt * dt) / (dot3(u, u) * dot3(v, v));
  const ang = c2 === 0 ? 90 : c2 === 4 ? 0 : c2 === 2 ? 45 : 60;
  const why = { 0: c.t("Les deux droites sont parallèles.", "The two lines are parallel."), 90: c.t("Les directions des deux droites sont perpendiculaires : elles sont orthogonales.", "The directions of the two lines are perpendicular: the lines are orthogonal."), 45: c.t("La diagonale d'une face carrée fait 45° avec les côtés de cette face.", "The diagonal of a square face makes 45° with the sides of that face."), 60: c.t("Trois diagonales de faces forment un triangle équilatéral : ses angles font 60°.", "Three face diagonals form an equilateral triangle: its angles are 60°.") }[ang]!;
  return {
    statement: c.t("En cours de dessin technique, on fabrique un cube ABCDEFGH en fil de fer : ABCD est la face du bas, et E, F, G, H sont juste au-dessus de A, B, C, D.", "In the technical drawing class, a wire model of a cube ABCDEFGH is built: ABCD is the bottom face, and E, F, G, H are right above A, B, C, D."),
    question: c.t(`Quel est l'angle entre les droites (${l}) et (${m}), en degrés ?`, `What is the angle between the lines (${l}) and (${m}), in degrees?`), input: "number",
    spec: num(ang, { pit: ang === 90 ? [[0, c.t("Elles ne se coupent pas, mais leurs directions sont perpendiculaires.", "They do not meet, but their directions are perpendicular.")]] : [[90, c.t("Fais glisser une droite parallèlement à elle-même pour qu'elle coupe l'autre.", "Slide one line parallel to itself until it meets the other.")]] }),
    solution: [c.t(`On fait glisser (${m}) parallèlement à elle-même jusqu'à couper (${l}).`, `Slide (${m}) parallel to itself until it meets (${l}).`), why, `${ang}°`],
    hints: [c.t("L'angle de deux droites de l'espace se mesure après avoir déplacé l'une parallèlement à elle-même.", "The angle between two lines in space is measured after sliding one of them parallel to itself.")],
  };
};

// ── Réduction ──
const KS = [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5]] as const;
/** Un verre conique rempli en partie : l'eau forme une réduction. */
const verre: Case = (r, d, c) => {
  const [a, b] = r.pick(d === 3 ? KS.slice(0, 5) : KS), k = q(a, b), H = b * r.int(2, 4), h = (a * H) / b;
  const hints = [c.t("Longueurs × k, aires × k², volumes × k³.", "Lengths × k, areas × k², volumes × k³.")];
  const st = c.t(`Un verre conique, pointe en bas, mesure ${H} cm de haut. L'eau le remplit jusqu'à ${h} cm de hauteur : elle forme un petit cône, réduction du verre.`, `A conical glass, point down, is ${H} cm tall. Water fills it up to a height of ${h} cm, so the water forms a small cone, a reduction of the glass.`);
  if (d === 1) return { statement: st, question: c.t("Quel est le coefficient k de cette réduction ?", "What is the scale factor k of this reduction?"), input: "number", spec: num(k, { pit: [[q(b, a), c.t("Une réduction a un coefficient plus petit que 1 : petit ÷ grand.", "A reduction has a factor less than 1: small ÷ large.")], [q(H - h, H), c.t("On compare la hauteur de l'eau à celle du verre.", "Compare the height of the water with the height of the glass.")]] }), solution: [eqQ(`k = ${h}/${H}`, k)], hints };
  const V = b ** 3 * r.int(1, d === 2 ? 4 : 3), W = (V * a ** 3) / b ** 3;
  if (d === 2) return { statement: `${st} ${c.t(`Plein, le verre contient ${V} cm³.`, `The full glass holds ${V} cm³.`)}`, question: c.t("Quel volume d'eau contient-il, en cm³ ?", "What volume of water does it hold, in cm³?"), input: "number", spec: num(W, { pit: [[k.mul(q(V)), c.t("Un volume est multiplié par k³, pas par k.", "A volume is multiplied by k³, not by k.")], [k.mul(k).mul(q(V)), c.t("Un volume est multiplié par k³, pas par k².", "A volume is multiplied by k³, not by k².")]] }), solution: [eqQ(`k = ${h}/${H}`, k), `${V} × (${formatQ(k)})³ = ${W}`], hints };
  return {
    statement: c.t(`Un verre conique, pointe en bas, mesure ${H} cm de haut et contient ${V} cm³ quand il est plein. Il y a dedans ${W} cm³ d'eau.`, `A conical glass, point down, is ${H} cm tall and holds ${V} cm³ when full. It contains ${W} cm³ of water.`),
    question: c.t("Trouve le coefficient k du cône d'eau, puis la hauteur de l'eau, en cm.", "Find the scale factor k of the water cone, then the height of the water, in cm."),
    ...multi([["k", "k", num(k, { pit: [[q(W, V), c.t("Ce rapport des volumes vaut k³ : prends sa racine cubique.", "This ratio of volumes is k³: take its cube root.")]] })], ["h", c.t("Hauteur (cm)", "Height (cm)"), num(h)]]),
    solution: [eqQ(`k³ = ${W}/${V}`, k.mul(k).mul(k)), `k = ${formatQ(k)}`, `${H} × ${formatQ(k)} = ${h}`], hints,
  };
};

/** Un monument en pyramide coupé parallèlement à sa base. */
const monument: Case = (r, d, c) => {
  let a = 1, b = 2, u = 2, w = 1, V = 0, T = 0;
  for (;;) { [a, b] = r.pick(KS.slice(0, 4)) as unknown as [number, number]; u = r.int(2, 4); w = r.int(1, 3); if ((b ** 3 * w * w * u) % 3 === 0 && (w * w * u * a ** 3) % 3 === 0) { V = (b ** 3 * w * w * u) / 3; T = (w * w * u * a ** 3) / 3; break; } }
  const s = b * w, H = b * u, cut = H - a * u, k = q(a, b);
  const st = c.t(`Un monument en pierre à Yaoundé est une pyramide à base carrée de ${s} m de côté et de ${H} m de hauteur. On le coupe par un plan parallèle à la base, à ${cut} m au-dessus de la base.`, `A stone monument in Yaounde is a pyramid on a square base of side ${s} m, with height ${H} m. It is cut by a plane parallel to the base, ${cut} m above the base.`);
  const kl = c.t(`Petite pyramide du haut : hauteur ${H} − ${cut} = ${a * u}, ${eqQ(`k = ${a * u}/${H}`, k)}`, `Small top pyramid: height ${H} − ${cut} = ${a * u}, ${eqQ(`k = ${a * u}/${H}`, k)}`);
  const hints = [c.t("La petite pyramide du haut est une réduction : k = sa hauteur ÷ la hauteur totale.", "The small top pyramid is a reduction: k = its height ÷ the full height.")];
  if (d === 1) return { statement: st, question: c.t("Quel est le côté du carré de la section, en m ?", "What is the side of the square cross-section, in m?"), input: "number", spec: num(a * w, { pit: [[w * (b - a), c.t("k se calcule avec la hauteur de la petite pyramide du haut, pas avec la hauteur de la coupe.", "k uses the height of the small top pyramid, not the height of the cut.")]] }), solution: [kl, `${s} × ${formatQ(k)} = ${a * w}`], hints };
  if (d === 2) return { statement: st, question: c.t("Quelle est l'aire de la section, en m² ?", "What is the area of the cross-section, in m²?"), input: "number", spec: num(a * a * w * w, { pit: [[a * b * w * w, c.t("Une aire est multipliée par k², pas par k.", "An area is multiplied by k², not by k.")]] }), solution: [kl, `${s}² × (${formatQ(k)})² = ${a * a * w * w}`], hints };
  return {
    statement: st, question: c.t("Trouve le volume de la pyramide entière et celui de la partie sous la coupe, en m³.", "Find the volume of the whole pyramid and the volume of the part below the cut, in m³."),
    ...multi([["v", c.t("Pyramide entière (m³)", "Whole pyramid (m³)"), num(V)], ["t", c.t("Partie du bas (m³)", "Bottom part (m³)"), num(V - T, { pit: [[T, c.t("C'est la petite pyramide du haut : on demande ce qui reste en bas.", "That is the small top pyramid: the part below is asked for.")]] })]]),
    solution: [`V = ${s}² × ${H} ÷ 3 = ${c.n(V)}`, kl, c.t(`Petite pyramide : ${c.n(V)} × (${formatQ(k)})³ = ${c.n(T)}`, `Small pyramid: ${c.n(V)} × (${formatQ(k)})³ = ${c.n(T)}`), `${c.n(V)} − ${c.n(T)} = ${c.n(V - T)}`], hints,
  };
};

/** Maquette du château d'eau : échelle, peinture, contenance. */
const maquette: Case = (r, d, c) => {
  const hints = [c.t("Échelle 1/n : longueurs ÷ n, aires ÷ n², volumes ÷ n³.", "Scale 1/n: lengths ÷ n, areas ÷ n², volumes ÷ n³.")];
  const head = (n: number) => c.t(`Une maquette du château d'eau d'Ebolowa est construite à l'échelle 1/${n} : c'est une réduction de rapport 1/${n} du vrai château d'eau.`, `A scale model of the water tower of Ebolowa is built at scale 1/${n}: it is a reduction of the real tower with ratio 1/${n}.`);
  if (d === 1) {
    const n = r.pick([20, 25, 50, 100]), m = r.int(8, 40), H = q(m * n, 100);
    return { statement: `${head(n)} ${c.t(`La maquette mesure ${m} cm de haut.`, `The model is ${m} cm tall.`)}`, question: c.t("Quelle est la hauteur du vrai château d'eau, en m ?", "What is the height of the real tower, in m?"), input: "number", spec: nq(H, [[m * n, c.t("C'est la hauteur en cm : convertis en m.", "That is the height in cm: convert it to m.")], [q(m, n), c.t("Le vrai château d'eau est plus grand que la maquette.", "The real tower is bigger than the model.")]]), solution: [`${m} × ${n} = ${c.n(m * n)} cm`, `${c.n(m * n)} cm = ${c.dec(H)} m`], hints };
  }
  if (d === 2) {
    const n = r.pick([20, 50, 100]), p = r.int(12, 90), A = q(p * n * n, 10000);
    return { statement: `${head(n)} ${c.t(`La surface extérieure de la maquette mesure ${p} cm².`, `The outer surface of the model measures ${p} cm².`)}`, question: c.t("Quelle est la surface extérieure du vrai château d'eau, en m² ?", "What is the outer surface of the real tower, in m²?"), input: "number", spec: nq(A, [[q(p * n, 10000), c.t("Une aire est multipliée par n², pas par n.", "An area is multiplied by n², not by n.")], [p * n * n, c.t("C'est l'aire en cm² : 1 m² = 10 000 cm².", "That is the area in cm²: 1 m² = 10,000 cm².")]]), solution: [`${p} × ${n}² = ${c.n(p * n * n)} cm²`, `${c.n(p * n * n)} cm² = ${c.dec(A)} m²`], hints };
  }
  const n = r.pick([10, 20]), V = (n === 20 ? 8 : 1) * r.int(10, 60), L = q(V * 1000, n ** 3);
  return {
    statement: `${head(n)} ${c.t(`La cuve du vrai château d'eau contient ${V} m³.`, `The tank of the real tower holds ${V} m³.`)}`,
    question: c.t("Donne le rapport des volumes (maquette ÷ réel) sous forme de fraction, puis la contenance de la cuve de la maquette, en litres.", "Give the ratio of the volumes (model ÷ real) as a fraction, then the capacity of the model's tank, in litres."),
    ...multi([["r", c.t("Rapport des volumes", "Ratio of volumes"), num(q(1, n ** 3), { pit: [[q(1, n), c.t("Les volumes se divisent par n³.", "Volumes are divided by n³.")]] })], ["l", c.t("Litres", "Litres"), nq(L)]]),
    solution: [`(1/${n})³ = 1/${c.n(n ** 3)}`, `${V} ÷ ${c.n(n ** 3)} = ${c.dec(q(V, n ** 3))} m³`, `${c.dec(q(V, n ** 3))} m³ = ${c.dec(L)} L`], hints,
  };
};

/** Deux cornets de glace semblables. */
const cornet: Case = (r, d, c) => {
  const [a, b] = r.pick<readonly [number, number]>(d === 3 ? [[1, 2], [1, 3]] : [[1, 2], [2, 3], [3, 4], [2, 5], [3, 5]]), u = r.int(2, 5), k = q(a, b);
  const st = c.t(`Un glacier de Douala utilise deux cornets semblables en forme de cône : le petit mesure ${a * u} cm de haut, le grand ${b * u} cm.`, `An ice cream seller in Douala uses two similar cone-shaped wafers: the small one is ${a * u} cm tall and the large one ${b * u} cm.`);
  const kl = eqQ(`k = ${a * u}/${b * u}`, k), hints = [c.t("Du grand au petit : longueurs × k, aires × k², volumes × k³.", "From large to small: lengths × k, areas × k², volumes × k³.")];
  if (d === 1) { const t = r.int(1, 3), R = b * t; return { statement: `${st} ${c.t(`L'ouverture du grand cornet a un rayon de ${R} cm.`, `The opening of the large wafer has a radius of ${R} cm.`)}`, question: c.t("Quel est le rayon de l'ouverture du petit cornet, en cm ?", "What is the radius of the opening of the small wafer, in cm?"), input: "number", spec: num(a * t, { pit: [[q(b * b * t, a), c.t("Le petit cornet a un rayon plus petit : multiplie par k < 1.", "The small wafer has a smaller radius: multiply by k < 1.")]] }), solution: [kl, `${R} × ${formatQ(k)} = ${a * t}`], hints }; }
  if (d === 2) { const t = r.int(4, 20), A = b * b * t; return { statement: `${st} ${c.t(`Le grand cornet est fait de ${A} cm² de biscuit.`, `The large wafer is made with ${A} cm² of biscuit.`)}`, question: c.t("Combien de biscuit faut-il pour le petit cornet, en cm² ?", "How much biscuit does the small wafer need, in cm²?"), input: "number", spec: num(a * a * t, { pit: [[a * b * t, c.t("Une aire est multipliée par k², pas par k.", "An area is multiplied by k², not by k.")]] }), solution: [kl, `${A} × (${formatQ(k)})² = ${a * a * t}`], hints }; }
  return {
    statement: st, question: c.t("Combien de petits cornets de glace faut-il pour remplir un grand cornet, et combien de fois plus de biscuit le grand cornet utilise-t-il ?", "How many small cones of ice cream are needed to fill one large cone, and how many times more biscuit does the large wafer use?"),
    ...multi([["v", c.t("Petits cornets", "Small cones"), num(b ** 3, { pit: [[b, c.t("Un volume change avec k³, pas avec k.", "A volume changes with k³, not with k.")], [b * b, c.t("Un volume change avec k³, pas avec k².", "A volume changes with k³, not with k².")]] })], ["a", c.t("Fois plus de biscuit", "Times more biscuit"), num(b * b)]]),
    solution: [kl, c.t(`Volumes : ${b}³ = ${b ** 3}`, `Volumes: ${b}³ = ${b ** 3}`), c.t(`Aires : ${b}² = ${b * b}`, `Areas: ${b}² = ${b * b}`)], hints,
  };
};

// ── Thalès ──
/** Une rampe soutenue par un poteau vertical. */
const rampe: Case = (r, d, c) => {
  const [H0, L0, A0] = r.pick([[5, 12, 13], [7, 24, 25], [8, 15, 17]] as const), m = r.int(2, 4), j = r.int(1, m - 1), H = H0 * m, L = L0 * m, x = L0 * j, PQ = H0 * j, AQ = A0 * j;
  const st = c.t(`Au centre de santé de Mbouda, une rampe [AB] part du sol en A et arrive au seuil B, à ${H} dm au-dessus du sol et à ${L} dm de A à l'horizontale. Un poteau vertical [PQ] soutient la rampe : P est au sol entre A et le pied du seuil, Q est sur la rampe.`, `At the health centre of Mbouda, a ramp [AB] starts on the ground at A and reaches the doorstep B, ${H} dm above the ground and ${L} dm from A horizontally. A vertical post [PQ] holds the ramp: P is on the ground between A and the foot of the doorstep, and Q is on the ramp.`);
  const hints = [c.t("Le poteau et le mur sous le seuil sont parallèles : c'est une configuration de Thalès de sommet A.", "The post and the wall under the doorstep are parallel: it is a similar-triangles figure with vertex A.")];
  if (d === 1) return { statement: `${st} AP = ${x} dm.`, question: c.t("Quelle est la hauteur du poteau PQ, en dm ?", "How tall is the post PQ, in dm?"), input: "number", spec: num(PQ, { pit: [[H - PQ, c.t("Ce calcul donne ce qui manque au poteau pour atteindre le seuil.", "That gives what the post lacks to reach the doorstep.")], [q(H * x, A0 * m), c.t("AP est une longueur horizontale : compare-la à la distance horizontale, pas à la rampe.", "AP is a horizontal length: compare it with the horizontal distance, not with the ramp.")]] }), solution: [`AP/${L} = PQ/${H}`, `PQ = ${H} × ${x} ÷ ${L} = ${PQ}`], hints };
  if (d === 2) return { statement: `${st} ${c.t(`Le poteau mesure ${PQ} dm.`, `The post is ${PQ} dm tall.`)}`, question: c.t("À quelle distance de A est son pied P, en dm ?", "How far from A is its foot P, in dm?"), input: "number", spec: num(x, { pit: [[q(PQ * H, L), c.t("Le rapport est à l'envers : AP ÷ horizontale = PQ ÷ hauteur du seuil.", "The ratio is upside down: AP ÷ horizontal = PQ ÷ height of the doorstep.")], [L - x, c.t("C'est la distance entre P et le pied du seuil.", "That is the distance from P to the foot of the doorstep.")]] }), solution: [`AP/${L} = ${PQ}/${H}`, `AP = ${L} × ${PQ} ÷ ${H} = ${x}`], hints };
  return {
    statement: `${st} AP = ${x} dm.`, question: c.t("Trouve la hauteur du poteau PQ et la longueur AQ le long de la rampe, en dm.", "Find the height of the post PQ and the length AQ along the ramp, in dm."),
    ...multi([["p", "PQ", num(PQ)], ["q", "AQ", num(AQ, { pit: [[x, c.t("AQ est le long de la rampe, pas au sol.", "AQ is along the ramp, not on the ground.")]] })]]),
    solution: [c.t(`Longueur de la rampe : AB = √(${L}² + ${H}²) = ${A0 * m}`, `Length of the ramp: AB = √(${L}² + ${H}²) = ${A0 * m}`), `AP/${L} = PQ/${H} = AQ/${A0 * m} = ${formatQ(q(x, L))}`, `PQ = ${PQ} ; AQ = ${AQ}`], hints,
  };
};

/** L'ombre d'un bâton et celle d'un manguier. */
const ombre: Case = (r, d, c) => {
  const s = q(r.pick([10, 12, 15, 20]), 10), a = q(r.int(6, 20), 10), f = r.int(3, 8), b = a.mul(q(f)), T = s.mul(q(f));
  const hints = [c.t("Les rayons du soleil sont parallèles : hauteur ÷ ombre est le même pour le bâton et l'arbre.", "Sun rays are parallel: height ÷ shadow is the same for the stick and the tree.")];
  if (d === 1) return { statement: c.t(`Pour mesurer un manguier de la cour du lycée de Mbalmayo, Tabi plante un bâton vertical de ${c.dec(s)} m. Au même moment, l'ombre du bâton mesure ${c.dec(a)} m et celle de l'arbre ${c.dec(b)} m.`, `To measure a mango tree in the school yard of Mbalmayo, Tabi plants a vertical stick ${c.dec(s)} m tall. At the same moment, the stick's shadow is ${c.dec(a)} m long and the tree's shadow is ${c.dec(b)} m long.`), question: c.t("Quelle est la hauteur de l'arbre, en m ?", "How tall is the tree, in m?"), input: "number", spec: nq(T, [[s.mul(a).div(b), c.t("Le rapport est à l'envers : l'arbre est plus grand que le bâton.", "The ratio is upside down: the tree is taller than the stick.")], [s.add(b).sub(a), c.t("Thalès multiplie, il n'ajoute pas la différence.", "Similar triangles multiply; they do not add the difference.")]]), solution: [`h/${c.dec(s)} = ${c.dec(b)}/${c.dec(a)}`, `h = ${c.dec(s)} × ${c.dec(b)} ÷ ${c.dec(a)} = ${c.dec(T)}`], hints };
  if (d === 2) return { statement: c.t(`Pour vérifier une méthode, Tabi plante un bâton vertical de ${c.dec(s)} m dans la cour du lycée de Mbalmayo, près d'un manguier de ${c.dec(T)} m de haut. L'ombre du bâton mesure ${c.dec(a)} m.`, `To test a method, Tabi plants a vertical stick ${c.dec(s)} m tall in the school yard of Mbalmayo, near a mango tree ${c.dec(T)} m tall. The stick's shadow is ${c.dec(a)} m long.`), question: c.t("Quelle est la longueur de l'ombre de l'arbre au même moment, en m ?", "How long is the tree's shadow at the same moment, in m?"), input: "number", spec: nq(b, [[s.mul(T).div(a), c.t("Le rapport ombre ÷ hauteur doit être le même pour les deux.", "The ratio shadow ÷ height must be the same for both.")]]), solution: [`${c.t("ombre", "shadow")}/${c.dec(T)} = ${c.dec(a)}/${c.dec(s)}`, `${c.dec(T)} × ${c.dec(a)} ÷ ${c.dec(s)} = ${c.dec(b)}`], hints };
  const x = a.mul(q(f - 1));
  return {
    statement: c.t(`Pour mesurer un manguier, Tabi plante un bâton vertical de ${c.dec(s)} m à ${c.dec(x)} m du pied de l'arbre, de sorte que le bout de son ombre tombe juste sur le bout de l'ombre de l'arbre. L'ombre du bâton mesure ${c.dec(a)} m.`, `To measure a mango tree, Tabi plants a vertical stick ${c.dec(s)} m tall, ${c.dec(x)} m from the foot of the tree, so that the tip of its shadow falls exactly on the tip of the tree's shadow. The stick's shadow is ${c.dec(a)} m long.`),
    question: c.t("Trouve la longueur de l'ombre de l'arbre et la hauteur de l'arbre, en m.", "Find the length of the tree's shadow and the height of the tree, in m."),
    ...multi([["o", c.t("Ombre de l'arbre (m)", "Tree's shadow (m)"), nq(b)], ["h", c.t("Hauteur (m)", "Height (m)"), nq(T, [[s.mul(x).div(a), c.t("L'ombre de l'arbre va du pied de l'arbre au bout commun des ombres.", "The tree's shadow goes from the foot of the tree to the common tip.")]])]]),
    solution: [`${c.dec(x)} + ${c.dec(a)} = ${c.dec(b)}`, `h = ${c.dec(s)} × ${c.dec(b)} ÷ ${c.dec(a)} = ${c.dec(T)}`], hints,
  };
};

/** Réciproque de Thalès : la barre de la console est-elle parallèle ? */
const etagere: Case = (r, d, c) => {
  for (;;) {
    const p = r.int(1, 4), t = r.int(p + 1, 7); if (gcd(p, t) !== 1) continue;
    const u = r.int(2, 5), v = r.int(2, 5), par = r.pick([true, false]), AM = p * u, AB = t * u, AC = t * v, AN = par ? p * v : p * v + r.pick([-1, 1]);
    if (AN <= 0 || AN >= AC || (!par && AN * AB === AM * AC) || u === v) continue;
    const s = (x: number) => (d === 2 ? c.dec(q(x, 10)) : String(x)), unit = d === 2 ? "m" : "cm", and = c.t(" et ", " and ");
    const data = d === 3 ? `AM = ${AM} ${unit}, MB = ${AB - AM} ${unit}, AN = ${AN} ${unit}${and}NC = ${AC - AN} ${unit}` : `AM = ${s(AM)} ${unit}, AB = ${s(AB)} ${unit}, AN = ${s(AN)} ${unit}${and}AC = ${s(AC)} ${unit}`;
    const [r1, r2] = d === 3 ? ["AM/MB", "AN/NC"] : ["AM/AB", "AN/AC"];
    const v1 = d === 3 ? q(AM, AB - AM) : q(AM, AB), v2 = d === 3 ? q(AN, AC - AN) : q(AN, AC);
    const yes = c.t(`Oui : ${r1} = ${r2}, donc (MN) est parallèle à (BC)`, `Yes: ${r1} = ${r2}, so MN is parallel to BC`), no = c.t(`Non : ${r1} ≠ ${r2}, donc (MN) n'est pas parallèle à (BC)`, `No: ${r1} ≠ ${r2}, so MN is not parallel to BC`);
    const cant = c.t("On ne peut pas savoir sans mesurer MN et BC", "We cannot tell without measuring MN and BC");
    return {
      statement: c.t(`Un atelier de menuiserie d'Édéa fabrique une console triangulaire ABC, avec M sur [AB] et N sur [AC]. ${data}.`, `A carpentry workshop in Edea makes a triangle-shaped shelf bracket ABC, with M on [AB] and N on [AC]. ${data}.`),
      question: c.t("La barre [MN] est-elle parallèle à [BC] ?", "Is the bar [MN] parallel to [BC]?"),
      ...choice(r, par ? yes : no, [[par ? no : yes, c.t("Compare les deux rapports en les simplifiant.", "Compare the two ratios after simplifying them.")], [cant, c.t("La réciproque n'utilise que les deux rapports pris depuis A.", "The converse only uses the two ratios taken from A.")]]),
      solution: [`${r1} = ${formatQ(v1)}`, `${r2} = ${formatQ(v2)}`, par ? yes : no],
      hints: [c.t("Réciproque de Thalès : si A, M, B et A, N, C sont alignés dans le même ordre et si les rapports sont égaux, les droites sont parallèles.", "Converse: if A, M, B and A, N, C are in line in the same order and the ratios are equal, the lines are parallel.")],
    };
  }
};

/** Mesurer la largeur d'un fleuve sans le traverser. */
const fleuve: Case = (r, d, c) => {
  let g = 1, m = 4, n = 5, p = 1, w = 1;
  for (;;) { g = r.int(1, 4); m = r.int(4, 12); const tt = r.int(2, 10); n = m + g; p = g * tt; w = m * tt; if (w >= 20 && w <= 120 && p >= 5 && p <= 40) break; }
  const st = c.t("Pour trouver la largeur de la Sanaga sans la traverser, des géomètres visent un arbre A sur la rive d'en face. Sur leur rive, M et N sont au bord de l'eau, B et C plus loin dans les terres : A, M, B sont alignés, A, N, C aussi, et (MN) est parallèle à (BC).", "To find the width of the Sanaga River without crossing it, surveyors aim at a tree A on the far bank. On their bank, M and N are at the water's edge and B and C are further inland: A, M, B are in line, so are A, N, C, and MN is parallel to BC.");
  const hints = [c.t("AM/AB = AN/AC = MN/BC, avec AB = AM + MB.", "AM/AB = AN/AC = MN/BC, with AB = AM + MB.")];
  if (d === 1) return { statement: `${st} ${c.t(`Ici le fleuve fait ${w} m de large (AM = ${w} m), MB = ${p} m et MN = ${m} m.`, `Here the river is ${w} m wide (AM = ${w} m), MB = ${p} m and MN = ${m} m.`)}`, question: c.t("Quelle longueur BC doivent-ils trouver, en m ?", "What length BC should they find, in m?"), input: "number", spec: num(n, { pit: [[m + p, c.t("Thalès compare des rapports : on n'ajoute pas MB à MN.", "Use ratios: do not add MB to MN.")]] }), solution: [`AB = ${w} + ${p} = ${w + p}`, `BC = ${m} × ${w + p} ÷ ${w} = ${n}`], hints };
  if (d === 2) return { statement: `${st} ${c.t(`Ils mesurent MB = ${p} m, MN = ${m} m et BC = ${n} m.`, `They measure MB = ${p} m, MN = ${m} m and BC = ${n} m.`)}`, question: c.t("Quelle est la largeur AM du fleuve, en m ?", "How wide is the river (AM), in m?"), input: "number", spec: nq(q(w), [[q(m * p, n), c.t("AB n'est pas MB : AB = AM + MB, avec AM inconnu.", "AB is not MB: AB = AM + MB, with AM unknown.")]]), solution: [`AM/(AM + ${p}) = ${m}/${n}`, `${n} × AM = ${m} × AM + ${m * p}`, `AM = ${m * p} ÷ ${g} = ${w}`], hints };
  const cc = g * r.int(2, 6), AN = (m * cc) / g;
  return {
    statement: `${st} ${c.t(`Ils mesurent MB = ${p} m, MN = ${m} m, BC = ${n} m et NC = ${cc} m.`, `They measure MB = ${p} m, MN = ${m} m, BC = ${n} m and NC = ${cc} m.`)}`, question: c.t("Trouve la largeur AM du fleuve et la distance AN, en m.", "Find the width AM of the river and the distance AN, in m."),
    ...multi([["m", "AM", num(w)], ["n", "AN", num(AN, { pit: [[q(m * cc, n), c.t("AC = AN + NC, avec AN inconnu.", "AC = AN + NC, with AN unknown.")]] })]]),
    solution: [`AM/(AM + ${p}) = ${m}/${n}`, `AM = ${m * p} ÷ ${g} = ${w}`, `AN/(AN + ${cc}) = ${m}/${n}`, `AN = ${m * cc} ÷ ${g} = ${AN}`], hints,
  };
};

// ── Angles et cercle ──
/** Un stade rond : le but vu depuis les tribunes. */
const stade: Case = (r, d, c) => {
  const x = r.int(20, 80), head = c.t("Dans le stade rond de Japoma, le but [AB] est une corde du cercle des tribunes, de centre O.", "In the round stadium of Japoma, the goal [AB] is a chord of the circle of the stands, with centre O.");
  const hints = [c.t("Deux angles inscrits qui interceptent le même arc sont égaux ; l'angle au centre est le double.", "Two angles on the same arc are equal; the angle at the centre is double.")];
  if (d === 1) return { statement: `${head} ${c.t(`Les spectateurs S et T sont assis sur le même arc AB. Depuis S, on voit le but sous l'angle ASB = ${x}°.`, `Spectators S and T sit on the same arc AB. From S the goal is seen under the angle ASB = ${x}°.`)}`, question: c.t("Sous quel angle ATB voit-on le but depuis T, en degrés ?", "Under what angle ATB is the goal seen from T, in degrees?"), input: "number", spec: num(x, { pit: [[2 * x, c.t("Le double, c'est l'angle au centre. T est sur le cercle, comme S.", "Double is the angle at the centre. T is on the circle, like S.")], [180 - x, c.t("T est sur le même arc que S, pas sur l'arc opposé.", "T is on the same arc as S, not on the opposite arc.")]] }), solution: [c.t("ASB et ATB interceptent le même arc AB.", "ASB and ATB stand on the same arc AB."), `ATB = ${x}°`], hints };
  if (d === 2) return { statement: `${head} ${c.t(`S est assis sur le grand arc et voit le but sous l'angle ASB = ${x}°. U est assis sur le petit arc, derrière le but.`, `S sits on the large arc and sees the goal under the angle ASB = ${x}°. U sits on the small arc, behind the goal.`)}`, question: c.t("Combien mesure l'angle AUB, en degrés ?", "What is angle AUB, in degrees?"), input: "number", spec: num(180 - x, { pit: [[x, c.t("U n'est pas sur le même arc que S : ASBU est un quadrilatère inscrit.", "U is not on the same arc as S: ASBU is a cyclic quadrilateral.")]] }), solution: [c.t("ASBU est inscrit dans le cercle : ses angles opposés font 180°.", "ASBU is inscribed in the circle: its opposite angles add up to 180°."), `AUB = 180 − ${x} = ${180 - x}`], hints: [...hints, c.t("Dans un quadrilatère inscrit, les angles opposés sont supplémentaires.", "In a cyclic quadrilateral, opposite angles add up to 180°.")] };
  return { statement: `${head} ${c.t(`L'angle au centre AOB mesure ${2 * x}°. S est assis sur le grand arc et U sur le petit arc, derrière le but.`, `The angle at the centre AOB is ${2 * x}°. S sits on the large arc and U on the small arc behind the goal.`)}`, question: c.t("Trouve l'angle ASB et l'angle AUB, en degrés.", "Find angle ASB and angle AUB, in degrees."), ...multi([["s", "ASB", num(x, { pit: [[2 * x, c.t("L'angle inscrit est la moitié de l'angle au centre.", "The angle on the circle is half the angle at the centre.")]] })], ["u", "AUB", num(180 - x)]]), solution: [`ASB = ${2 * x} ÷ 2 = ${x}`, `AUB = 180 − ${x} = ${180 - x}`], hints };
};

/** Une case ronde : la corde tendue sur un diamètre. */
const caseRonde: Case = (r, d, c) => {
  const head = c.t("Le sol d'une case ronde de Foumban est un cercle de centre O. Une corde est tendue sur un diamètre [AB], et un poteau se dresse en un point C du bord.", "The floor of a round hut in Foumban is a circle with centre O. A rope is stretched along a diameter [AB], and a pole stands at a point C on the edge.");
  const hints = [c.t("Un triangle inscrit dans un demi-cercle est rectangle : l'angle droit est en C.", "A triangle drawn in a semicircle has a right angle at C.")];
  if (d === 2) {
    const [a0, b0, h0] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25]] as const), sw = r.pick([true, false]), a = sw ? b0 : a0, b = sw ? a0 : b0;
    return { statement: `${head} ${c.t(`AC = ${a} m et BC = ${b} m.`, `AC = ${a} m and BC = ${b} m.`)}`, question: c.t("Quel est le rayon du sol, en m ?", "What is the radius of the floor, in m?"), input: "number", spec: nq(q(h0, 2), [[h0, c.t("C'est le diamètre AB : le rayon en est la moitié.", "That is the diameter AB: the radius is half of it.")]]), solution: [c.t("ACB est rectangle en C.", "ACB has a right angle at C."), `AB = √(${a}² + ${b}²) = ${h0}`, `${h0} ÷ 2 = ${c.dec(q(h0, 2))}`], hints };
  }
  const x = r.int(15, 75);
  if (d === 1) return { statement: `${head} ${c.t(`L'angle CAB mesure ${x}°.`, `Angle CAB = ${x}°.`)}`, question: c.t("Combien mesure l'angle CBA, en degrés ?", "What is angle CBA, in degrees?"), input: "number", spec: num(90 - x, { pit: [[180 - x, c.t("N'oublie pas l'angle droit en C.", "Do not forget the right angle at C.")], [x, c.t("Le triangle n'est pas isocèle en C.", "The triangle is not isosceles at C.")]] }), solution: [c.t("ACB = 90° (demi-cercle).", "ACB = 90° (semicircle)."), `CBA = 180 − 90 − ${x} = ${90 - x}`], hints };
  return { statement: `${head} ${c.t(`L'angle CAB mesure ${x}°.`, `Angle CAB = ${x}°.`)}`, question: c.t("Trouve l'angle BOC et l'angle OCB, en degrés.", "Find angle BOC and angle OCB, in degrees."), ...multi([["b", "BOC", num(2 * x, { pit: [[x, c.t("L'angle au centre est le double de l'angle inscrit CAB.", "The angle at the centre is double the angle CAB on the circle.")]] })], ["c", "OCB", num(90 - x)]]), solution: [`BOC = 2 × ${x} = ${2 * x}`, c.t(`OB = OC : OCB est isocèle, OCB = (180 − ${2 * x}) ÷ 2 = ${90 - x}`, `OB = OC: OCB is isosceles, OCB = (180 − ${2 * x}) ÷ 2 = ${90 - x}`)], hints: [...hints, c.t("OB et OC sont deux rayons.", "OB and OC are both radii.")] };
};

/** L'horloge de la poste : angles au centre et angles inscrits. */
const horloge: Case = (r, d, c) => {
  const st = c.t("L'horloge murale de la poste de Bamenda est un cercle de centre O ; ses 12 nombres sont régulièrement répartis sur le bord.", "The wall clock of the post office in Bamenda is a circle with centre O; its 12 numbers are equally spaced on the edge.");
  const hints = [c.t("Entre deux nombres voisins, l'angle au centre vaut 360 ÷ 12 = 30°.", "Between two neighbouring numbers, the angle at the centre is 360 ÷ 12 = 30°.")];
  if (d === 2) {
    const [a, b] = two(r, () => r.int(1, 11)).sort((x, y) => x - y) as [number, number];
    return { statement: st, question: c.t(`On tend deux fils depuis le 12 vers le ${a} et vers le ${b}. Quel angle font les deux fils au 12, en degrés ?`, `Two strings go from the mark 12 to the marks ${a} and ${b}. What angle do the two strings make at the mark 12, in degrees?`), input: "number", spec: num(15 * (b - a), { pit: [[30 * (b - a), c.t("C'est l'angle au centre. Le 12 est sur le cercle : on prend la moitié.", "That is the angle at the centre. The mark 12 is on the circle: take half.")]] }), solution: [c.t(`Angle au centre entre ${a} et ${b} : ${b - a} × 30 = ${30 * (b - a)}°`, `Angle at the centre between ${a} and ${b}: ${b - a} × 30 = ${30 * (b - a)}°`), c.t(`Angle inscrit au 12 : ${30 * (b - a)} ÷ 2 = ${15 * (b - a)}°`, `Angle at the mark 12: ${30 * (b - a)} ÷ 2 = ${15 * (b - a)}°`)], hints: [...hints, c.t("Un angle inscrit vaut la moitié de l'angle au centre qui intercepte le même arc.", "An angle on the circle is half the angle at the centre on the same arc.")] };
  }
  const h = r.int(1, 11);
  if (d === 1) { const g = Math.min(30 * h, 360 - 30 * h); return { statement: st, question: c.t(`À ${h} heures pile, quel est le plus petit angle entre les deux aiguilles, en degrés ?`, `At ${h} o'clock exactly, what is the smaller angle between the two hands, in degrees?`), input: "number", spec: num(g, { pit: [[360 - g, c.t("C'est le grand angle : prends le plus petit des deux.", "That is the larger angle: take the smaller one.")]] }), solution: [c.t(`Les aiguilles sont sur le 12 et sur le ${h}.`, `The hands point to 12 and to ${h}.`), `${Math.min(h, 12 - h)} × 30 = ${g}°`], hints }; }
  const diff = Math.abs(30 * h + 15 - 180), g = Math.min(diff, 360 - diff), naive = Math.min(Math.abs(30 * h - 180), 360 - Math.abs(30 * h - 180));
  return { statement: st, question: c.t(`À ${h} h 30, quel est le plus petit angle entre les deux aiguilles, en degrés ?`, `At half past ${h}, what is the smaller angle between the two hands, in degrees?`), input: "number", spec: num(g, { pit: [[naive, c.t("En une demi-heure, la petite aiguille a avancé de 15°.", "In half an hour the hour hand has moved 15°.")]] }), solution: [c.t("La grande aiguille est sur le 6 : 180°.", "The minute hand is on the 6: 180°."), c.t(`La petite aiguille est à mi-chemin entre ${h} et ${h + 1} : ${30 * h} + 15 = ${30 * h + 15}°`, `The hour hand is halfway between ${h} and ${h + 1}: ${30 * h} + 15 = ${30 * h + 15}°`), c.t(`Écart : ${g}°`, `Gap: ${g}°`)], hints: [...hints, c.t("En une heure, la petite aiguille avance de 30°.", "In one hour the hour hand moves 30°.")] };
};

/** Un jardin rond : quadrilatère inscrit et tangente. */
const jardin: Case = (r, d, c) => {
  const hints = [c.t("Dans un quadrilatère inscrit, les angles opposés font 180°.", "In a cyclic quadrilateral, opposite angles add up to 180°.")];
  const head = c.t("Quatre lampadaires A, B, C et D sont plantés dans cet ordre sur le bord d'un jardin rond de Buea : ABCD est inscrit dans le cercle de centre O.", "Four lamps A, B, C and D stand in this order on the edge of a round garden in Buea, so ABCD is inscribed in the circle with centre O.");
  if (d === 1) { const x = r.int(50, 130); return { statement: `${head} ${c.t(`L'angle DAB mesure ${x}°.`, `Angle DAB = ${x}°.`)}`, question: c.t("Combien mesure l'angle BCD, en degrés ?", "What is angle BCD, in degrees?"), input: "number", spec: num(180 - x, { pit: [[x, c.t("Les angles opposés ne sont pas égaux : ils font 180° ensemble.", "Opposite angles are not equal: together they make 180°.")], [360 - x, c.t("Ce sont 180° en tout, pas 360°.", "It is 180° in all, not 360°.")]] }), solution: [c.t("DAB et BCD sont opposés dans ABCD.", "DAB and BCD are opposite angles of ABCD."), `BCD = 180 − ${x} = ${180 - x}`], hints }; }
  if (d === 2) { const y = r.int(25, 80); return { statement: `${head} ${c.t(`L'angle au centre BOD qui intercepte l'arc passant par C mesure ${2 * y}°.`, `The angle at the centre BOD standing on the arc through C is ${2 * y}°.`)}`, question: c.t("Combien mesure l'angle BCD, en degrés ?", "What is angle BCD, in degrees?"), input: "number", spec: num(180 - y, { pit: [[y, c.t("C'est l'angle BAD. L'angle BCD lui est supplémentaire.", "That is angle BAD. Angle BCD adds up with it to 180°.")], [180 - 2 * y, c.t("Prends d'abord la moitié de l'angle au centre.", "Take half the angle at the centre first.")]] }), solution: [c.t(`BAD intercepte le même arc : BAD = ${2 * y} ÷ 2 = ${y}`, `BAD stands on that arc: BAD = ${2 * y} ÷ 2 = ${y}`), `BCD = 180 − ${y} = ${180 - y}`], hints }; }
  const x = r.int(20, 80);
  return {
    statement: c.t(`Une allée droite touche un jardin rond de Buea au point A : elle est tangente au cercle de centre O. La corde [AB] fait un angle de ${x}° avec l'allée, et un lampadaire C est sur le bord, de l'autre côté de [AB].`, `A straight path touches a round garden in Buea at the point A: it is tangent to the circle with centre O. The chord [AB] makes an angle of ${x}° with the path, and a lamp C stands on the edge, on the other side of [AB].`),
    question: c.t("Trouve l'angle ACB et l'angle AOB, en degrés.", "Find angle ACB and angle AOB, in degrees."),
    ...multi([["c", "ACB", num(x, { pit: [[90 - x, c.t("Angle entre la tangente et la corde = angle inscrit dans l'autre segment.", "Angle between tangent and chord = angle in the other segment.")]] })], ["o", "AOB", num(2 * x)]]),
    solution: [c.t(`L'angle entre la tangente et la corde vaut l'angle inscrit ACB : ${x}°.`, `The angle between the tangent and the chord equals the angle ACB on the circle: ${x}°.`), `AOB = 2 × ${x} = ${2 * x}`], hints: [c.t("L'angle entre une tangente et une corde est égal à l'angle inscrit dans le segment opposé.", "The angle between a tangent and a chord equals the angle in the alternate segment.")],
  };
};

// ── Rapports trigonométriques ──
/** Une échelle contre un mur. */
const echelle: Case = (r, d, c) => {
  const hints = [c.t("cos 60° = 1/2 ; cos = adjacent ÷ hypoténuse.", "cos 60° = 1/2; cos = adjacent ÷ hypotenuse.")];
  if (d === 1) { const L = r.int(3, 12); return { statement: c.t(`Une échelle de ${L} m est appuyée contre le mur d'une maison de Bafia et fait un angle de 60° avec le sol.`, `A ladder ${L} m long leans against the wall of a house in Bafia and makes an angle of 60° with the ground.`), question: c.t("À quelle distance du mur est son pied, en m ?", "How far is its foot from the wall, in m?"), input: "number", spec: nq(q(L, 2), [[2 * L, c.t("Le pied est plus près du mur que la longueur de l'échelle : multiplie par cos 60°.", "The foot is closer than the length of the ladder: multiply by cos 60°.")]]), solution: [`cos 60° = d ÷ ${L}`, `d = ${L} × 1/2 = ${c.dec(q(L, 2))}`], hints }; }
  if (d === 2) { const D = q(r.int(15, 45), 10); return { statement: c.t(`Une échelle doit être appuyée contre le mur d'une maison de Bafia avec un angle de 60° au sol, son pied à ${c.dec(D)} m du mur.`, `A ladder must lean against the wall of a house in Bafia at 60° with the ground, with its foot ${c.dec(D)} m from the wall.`), question: c.t("Quelle doit être la longueur de l'échelle, en m ?", "How long must the ladder be, in m?"), input: "number", spec: nq(D.mul(q(2)), [[D.div(q(2)), c.t("L'échelle est l'hypoténuse : elle est plus longue que la distance au sol.", "The ladder is the hypotenuse: it is longer than the distance on the ground.")]]), solution: [`cos 60° = ${c.dec(D)} ÷ L`, `L = ${c.dec(D)} ÷ 1/2 = ${c.dec(D.mul(q(2)))}`], hints }; }
  const [hh, b, l] = r.pick([[4, 3, 5], [8, 6, 10], [12, 5, 13], [15, 8, 17], [12, 9, 15]] as const), cs = q(b, l);
  return {
    statement: c.t(`Une échelle de ${l} m est appuyée contre le mur d'une maison de Bafia ; son pied est à ${b} m du mur, et α est l'angle entre l'échelle et le sol.`, `A ladder ${l} m long leans against the wall of a house in Bafia; its foot is ${b} m from the wall, and α is the angle between the ladder and the ground.`),
    question: c.t("Donne cos α sous forme de fraction, puis la hauteur atteinte sur le mur, en m.", "Give cos α as a fraction, then the height reached on the wall, in m."),
    ...multi([["c", "cos α", num(cs, { pit: [[q(hh, l), c.t("C'est sin α : le côté adjacent à α est au sol.", "That is sin α: the side next to α is on the ground.")], [q(l, b), c.t("La fraction est à l'envers.", "The fraction is upside down.")]] })], ["h", c.t("Hauteur (m)", "Height (m)"), num(hh)]]),
    solution: [eqQ(`cos α = ${b}/${l}`, cs), `h = √(${l}² − ${b}²) = ${hh}`], hints: [c.t("cos α = côté adjacent ÷ hypoténuse ; puis Pythagore.", "cos α = adjacent ÷ hypotenuse; then Pythagoras.")],
  };
};

/** Angle d'élévation d'un mât, angle de dépression depuis un phare. */
const elevation: Case = (r, d, c) => {
  const hints = [c.t("tan = côté opposé ÷ côté adjacent.", "tan = opposite ÷ adjacent.")];
  if (d < 3) {
    const [a, b] = r.pick([[1, 2], [2, 3], [3, 4], [3, 5], [5, 12], [4, 5], [5, 8]] as const), t = r.int(2, 9), tt = `${a}/${b}`;
    if (d === 1) return { statement: c.t(`D'un point P du sol, à ${b * t} m du pied d'une antenne de Bafang, on voit le sommet sous un angle d'élévation α, avec tan α = ${tt}.`, `From a point P on the ground, ${b * t} m from the foot of a phone mast in Bafang, the angle of elevation of the top is α, with tan α = ${tt}.`), question: c.t("Quelle est la hauteur de l'antenne, en m ?", "How tall is the mast, in m?"), input: "number", spec: num(a * t, { pit: [[q(b * b * t, a), c.t("La fraction est à l'envers : hauteur = distance × tan α.", "The fraction is upside down: height = distance × tan α.")]] }), solution: [`tan α = h ÷ ${b * t}`, `h = ${b * t} × ${tt} = ${a * t}`], hints };
    return { statement: c.t(`Du haut du phare de Limbé, à ${a * t} m au-dessus de la mer, on voit une pirogue sous un angle de dépression β, avec tan β = ${tt}.`, `From the top of the lighthouse of Limbe, ${a * t} m above the sea, the angle of depression of a fishing boat is β, with tan β = ${tt}.`), question: c.t("À quelle distance du pied du phare est la pirogue, en m ?", "How far is the boat from the foot of the lighthouse, in m?"), input: "number", spec: num(b * t, { pit: [[q(a * a * t, b), c.t("Ici on connaît le côté opposé : distance = hauteur ÷ tan β.", "Here the opposite side is known: distance = height ÷ tan β.")]] }), solution: [c.t("L'angle de dépression est égal à l'angle d'élévation vu de la pirogue.", "The angle of depression equals the angle of elevation seen from the boat."), `tan β = ${a * t} ÷ d`, `d = ${a * t} ÷ ${tt} = ${b * t}`], hints };
  }
  const [a, b, h] = r.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [4, 3, 5]] as const), t = r.int(2, 6), e = q(r.int(12, 18), 10), H = e.add(q(a * t));
  return {
    statement: c.t(`Les yeux de Ngono sont à ${c.dec(e)} m du sol. Debout à ${b * t} m d'une antenne de Bafang, Ngono voit le sommet sous un angle d'élévation α, avec tan α = ${a}/${b}.`, `Ngono's eyes are ${c.dec(e)} m above the ground. Standing ${b * t} m from a phone mast in Bafang, Ngono sees the top under an angle of elevation α, with tan α = ${a}/${b}.`),
    question: c.t("Trouve la hauteur de l'antenne et la longueur de la ligne de visée jusqu'au sommet, en m.", "Find the height of the mast and the length of the line of sight to the top, in m."),
    ...multi([["h", c.t("Hauteur (m)", "Height (m)"), nq(H, [[a * t, c.t("Ajoute la hauteur des yeux.", "Add the height of the eyes.")]])], ["v", c.t("Ligne de visée (m)", "Line of sight (m)"), num(h * t)]]),
    solution: [`${b * t} × ${a}/${b} = ${a * t}`, `${a * t} + ${c.dec(e)} = ${c.dec(H)}`, `√(${b * t}² + ${a * t}²) = ${h * t}`], hints,
  };
};

/** Une rampe d'hôpital : sinus et tangente. */
const pente: Case = (r, d, c) => {
  const [a, b, h] = r.pick([[5, 12, 13], [7, 24, 25], [8, 15, 17], [3, 4, 5], [9, 40, 41]] as const), t = r.int(1, 3), sn = q(a, h);
  const st = c.t(`Une rampe de l'hôpital de Bertoua mesure ${h * t} dm le long de la pente et s'élève de ${a * t} dm ; α est son angle avec le sol.`, `A ramp at the hospital of Bertoua is ${h * t} dm long along the slope and rises ${a * t} dm; α is its angle with the ground.`);
  const hs = [c.t("sin = côté opposé ÷ hypoténuse.", "sin = opposite ÷ hypotenuse.")];
  if (d === 1) return { statement: st, question: c.t("Donne sin α sous forme de fraction.", "Give sin α as a fraction."), input: "number", spec: num(sn, { pit: [[q(h, a), c.t("La fraction est à l'envers : l'hypoténuse va en bas.", "The fraction is upside down: the hypotenuse goes on the bottom.")], [q(a, b), c.t("C'est tan α. Le sinus utilise l'hypoténuse.", "That is tan α. Sine uses the hypotenuse.")]] }), solution: [eqQ(`sin α = ${a * t}/${h * t}`, sn)], hints: hs };
  if (d === 2) { const u = r.int(2, 5); return { statement: c.t(`Une rampe de l'hôpital de Bertoua fait un angle α avec le sol, avec sin α = ${a}/${h}. Elle mesure ${h * u} dm le long de la pente.`, `A ramp at the hospital of Bertoua makes an angle α with the ground, with sin α = ${a}/${h}. It is ${h * u} dm long along the slope.`), question: c.t("De combien s'élève-t-elle, en dm ?", "How high does it rise, in dm?"), input: "number", spec: num(a * u, { pit: [[q(h * h * u, a), c.t("Multiplie la longueur par sin α, ne divise pas.", "Multiply the length by sin α; do not divide.")]] }), solution: [`sin α = h ÷ ${h * u}`, `h = ${h * u} × ${a}/${h} = ${a * u}`], hints: hs }; }
  return { statement: st, question: c.t("Trouve la distance horizontale couverte, en dm, et tan α sous forme de fraction.", "Find the horizontal distance it covers, in dm, and tan α as a fraction."), ...multi([["b", c.t("Horizontale (dm)", "Horizontal (dm)"), num(b * t)], ["t", "tan α", num(q(a, b), { pit: [[q(a, h), c.t("C'est sin α : tan utilise le côté horizontal.", "That is sin α: tan uses the horizontal side.")]] })]]), solution: [`√(${h * t}² − ${a * t}²) = ${b * t}`, eqQ(`tan α = ${a * t}/${b * t}`, q(a, b))], hints: [c.t("Pythagore donne le côté horizontal ; tan = opposé ÷ adjacent.", "Pythagoras gives the horizontal side; tan = opposite ÷ adjacent.")] };
};

/** Un cerf-volant : choisir la bonne formule. */
const cerfVolant: Case = (r, d, c) => {
  const combos = d === 1 ? [["PK", "HK"], ["PK", "PH"]] : d === 2 ? [["PH", "HK"], ["HK", "PH"]] : [["HK", "PK"], ["PH", "PK"]];
  const [known, want] = r.pick(combos) as [string, string], v = r.int(20, 80);
  const DEF: Record<string, [string, string]> = { sin: ["HK", "PK"], cos: ["PH", "PK"], tan: ["HK", "PH"] };
  const fn = Object.keys(DEF).find((f) => DEF[f]!.includes(known) && DEF[f]!.includes(want))!, up = DEF[fn]![0] === want;
  const f = (g: string, mul: boolean) => `${want} = ${known} ${mul ? "×" : "÷"} ${g} α`, good = f(fn, up);
  const others = ["sin", "cos", "tan"].filter((g) => g !== fn);
  return {
    statement: c.t(`Brice fait voler un cerf-volant sur la plage de Kribi. La ficelle [PK] est bien tendue ; P est au niveau du sol et H est le point du sol juste sous le cerf-volant K, donc PHK est rectangle en H ; α est l'angle KPH. On connaît ${known} = ${v} m.`, `Brice flies a kite on the beach at Kribi. The string [PK] is tight and straight; P is at ground level and H is the point of the ground right below the kite K, so PHK has a right angle at H; α is the angle KPH. We know ${known} = ${v} m.`),
    question: c.t(`Quelle formule donne ${want} ?`, `Which formula gives ${want}?`),
    ...choice(r, good, [[f(fn, !up), c.t("Le bon rapport, mais à l'envers : regarde si la longueur cherchée est en haut ou en bas de la fraction.", "The right ratio, but the wrong way round: check whether the wanted length is on top of the fraction or below.")], [f(others[0]!, up), c.t(`${others[0]} α n'utilise pas ces deux côtés.`, `${others[0]} α does not use these two sides.`)], [f(others[1]!, up), c.t(`${others[1]} α n'utilise pas ces deux côtés.`, `${others[1]} α does not use these two sides.`)]]),
    solution: [c.t("HK est opposé à α, PH est adjacent, PK est l'hypoténuse.", "HK is opposite α, PH is next to α, PK is the hypotenuse."), `${fn} α = ${DEF[fn]![0]}/${DEF[fn]![1]}`, good],
    hints: [c.t("Repère les deux côtés en jeu, puis choisis sin, cos ou tan.", "Find the two sides involved, then choose sin, cos or tan.")],
  };
};

// ── Arcs et secteurs (π = 22/7) ──
/** Le balancier d'une horloge. */
const balancier: Case = (r, d, c) => {
  const k = r.int(1, 4), R = 7 * k, th = r.pick([18, 36, 45, 72, 90]), arc = q(th * 44 * k, 360), area = q(th * 154 * k * k, 360);
  const tail = c.t("On prend π = 22/7.", "Take π = 22/7.");
  const hints = [c.t("Arc = angle/360 × 2πr ; secteur = angle/360 × πr².", "Arc = angle/360 × 2πr; sector = angle/360 × πr².")];
  if (d === 1) return { statement: c.t(`Le balancier d'une horloge de Buea mesure ${R} cm ; en un aller, son bout tourne d'un angle de ${th}°. ${tail}`, `The pendulum of a wall clock in Buea is ${R} cm long; in one swing its tip turns through an angle of ${th}°. ${tail}`), question: c.t("Quelle distance parcourt son bout sur l'arc en un aller, en cm ?", "How far does the tip travel along its arc in one swing, in cm?"), input: "number", spec: nq(arc, [[44 * k, c.t("C'est le cercle entier : prends la part angle ÷ 360.", "That is the whole circle: take the fraction angle ÷ 360.")], [arc.div(q(2)), c.t("La longueur d'un cercle est 2πr, pas πr.", "The length of a circle is 2πr, not πr.")]]), solution: [`${th}/360 × 2 × 22/7 × ${R} = ${c.dec(arc)}`], hints };
  const st = c.t(`Le balancier d'une horloge de Buea mesure ${R} cm ; en un aller, son bout parcourt ${c.dec(arc)} cm sur un arc. ${tail}`, `The pendulum of a wall clock in Buea is ${R} cm long; in one swing its tip travels ${c.dec(arc)} cm along an arc. ${tail}`);
  const s1 = c.t(`Cercle entier : 2 × 22/7 × ${R} = ${44 * k} cm`, `Whole circle: 2 × 22/7 × ${R} = ${44 * k} cm`), s2 = `${c.dec(arc)} ÷ ${44 * k} × 360 = ${th}`;
  if (d === 2) return { statement: st, question: c.t("De quel angle tourne-t-il, en degrés ?", "Through what angle does it swing, in degrees?"), input: "number", spec: num(th, { pit: [[2 * th, c.t("Le cercle entier mesure 2πr, pas πr.", "The whole circle is 2πr long, not πr.")]] }), solution: [s1, s2], hints };
  return { statement: st, question: c.t("Trouve l'angle de l'aller, en degrés, et l'aire balayée par la tige en un aller, en cm².", "Find the angle of the swing, in degrees, and the area swept by the rod in one swing, in cm²."), ...multi([["a", c.t("Angle (°)", "Angle (°)"), num(th)], ["s", c.t("Aire (cm²)", "Area (cm²)"), nq(area, [[q(154 * k * k), c.t("C'est le disque entier.", "That is the whole disc.")]])]]), solution: [s1, s2, `${th}/360 × 22/7 × ${R}² = ${c.dec(area)}`], hints };
};

/** Un gâteau d'anniversaire coupé en parts égales. */
const gateau: Case = (r, d, c) => {
  const k = r.int(1, 3), R = 7 * k, n = r.pick([4, 5, 8, 10]), sl = q(154 * k * k, n), arc = q(44 * k, n), per = arc.add(q(2 * R));
  const tail = c.t("On prend π = 22/7.", "Take π = 22/7."), hints = [c.t("Une part est un secteur : son angle est 360 divisé par le nombre de parts.", "One slice is a sector: its angle is 360 divided by the number of slices.")];
  const st = c.t(`Un gâteau d'anniversaire rond à Kumba a un rayon de ${R} cm et il est coupé en ${n} parts égales. ${tail}`, `A round birthday cake in Kumba has a radius of ${R} cm and is cut into ${n} equal slices. ${tail}`);
  if (d === 1) return { statement: st, question: c.t("Quelle est l'aire du dessus d'une part, en cm² ?", "What is the area of the top of one slice, in cm²?"), input: "number", spec: nq(sl, [[154 * k * k, c.t("C'est tout le gâteau : divise par le nombre de parts.", "That is the whole cake: divide by the number of slices.")]]), solution: [`22/7 × ${R}² = ${154 * k * k}`, `${154 * k * k} ÷ ${n} = ${c.dec(sl)}`], hints };
  if (d === 2) return { statement: st, question: c.t("Quel est le périmètre du dessus d'une part (le bord arrondi et les deux coupes droites), en cm ?", "What is the perimeter of the top of one slice (the curved edge and the two straight cuts), in cm?"), input: "number", spec: nq(per, [[arc, c.t("Ajoute les deux coupes droites, qui sont des rayons.", "Add the two straight cuts, which are radii.")]]), solution: [c.t(`Bord arrondi : 2 × 22/7 × ${R} ÷ ${n} = ${c.dec(arc)}`, `Curved edge: 2 × 22/7 × ${R} ÷ ${n} = ${c.dec(arc)}`), `${c.dec(arc)} + 2 × ${R} = ${c.dec(per)}`], hints };
  return { statement: c.t(`Un gâteau d'anniversaire rond à Kumba a un rayon de ${R} cm. On le coupe en parts égales, et le dessus de chaque part a une aire de ${c.dec(sl)} cm². ${tail}`, `A round birthday cake in Kumba has a radius of ${R} cm. It is cut into equal slices, and the top of each slice has an area of ${c.dec(sl)} cm². ${tail}`), question: c.t("Combien y a-t-il de parts, et quel est l'angle de chaque part, en degrés ?", "How many slices are there, and what is the angle of each slice, in degrees?"), ...multi([["n", c.t("Parts", "Slices"), num(n)], ["a", c.t("Angle (°)", "Angle (°)"), num(360 / n, { pit: [[n, c.t("C'est le nombre de parts, pas l'angle.", "That is the number of slices, not the angle.")]] })]]), solution: [c.t(`Tout le gâteau : 22/7 × ${R}² = ${154 * k * k}`, `Whole cake: 22/7 × ${R}² = ${154 * k * k}`), `${154 * k * k} ÷ ${c.dec(sl)} = ${n}`, `360 ÷ ${n} = ${360 / n}`], hints };
};

/** L'essuie-glace d'un car : un secteur de couronne. */
const essuie: Case = (r, d, c) => {
  const a = r.int(3, 6), b = r.int(1, a - 1), R = 7 * a, rr = 7 * b, th = r.pick([90, 135, 180]);
  const arcO = q(th * 44 * a, 360), arcI = q(th * 44 * b, 360), area = q(th * 154 * (a * a - b * b), 360), full = q(th * 154 * a * a, 360), small = full.sub(area);
  const tail = c.t("On prend π = 22/7.", "Take π = 22/7."), hints = [c.t("La zone nettoyée est le grand secteur moins le petit secteur.", "The cleaned area is the large sector minus the small sector.")];
  const head = c.t(`L'essuie-glace d'un car tourne autour du point O d'un angle de ${th}°. Son bras mesure ${R} cm`, `The wiper of a coach windscreen turns about the point O through an angle of ${th}°. Its arm is ${R} cm long`);
  if (d < 3) {
    const st = `${head}${c.t(`, et sa raclette couvre la partie du bras située entre ${rr} cm et ${R} cm de O. ${tail}`, `, and its rubber blade covers the part of the arm from ${rr} cm to ${R} cm from O. ${tail}`)}`;
    if (d === 1) return { statement: st, question: c.t("Quelle distance parcourt le bout du bras, en cm ?", "How far does the tip of the arm travel, in cm?"), input: "number", spec: nq(arcO, [[arcI, c.t(`C'est le bout intérieur de la raclette : le bout du bras est à ${R} cm de O.`, `That is the inner end of the blade: the tip of the arm is ${R} cm from O.`)]]), solution: [`${th}/360 × 2 × 22/7 × ${R} = ${c.dec(arcO)}`], hints: [c.t("Arc = angle/360 × 2πr.", "Arc = angle/360 × 2πr.")] };
    return { statement: st, question: c.t("Quelle aire de vitre la raclette nettoie-t-elle, en cm² ?", "What area of glass does the blade clean, in cm²?"), input: "number", spec: nq(area, [[full, c.t("La raclette ne commence pas en O : enlève le petit secteur.", "The blade does not start at O: take away the small sector.")]]), solution: [`${th}/360 × 22/7 × ${R}² = ${c.dec(full)}`, `${th}/360 × 22/7 × ${rr}² = ${c.dec(small)}`, `${c.dec(full)} − ${c.dec(small)} = ${c.dec(area)}`], hints };
  }
  return {
    statement: `${head}${c.t(`, et sa raclette part du bout du bras vers O ; elle nettoie ${c.dec(area)} cm² de vitre. ${tail}`, `, and its rubber blade starts at the tip of the arm and goes towards O; it cleans ${c.dec(area)} cm² of glass. ${tail}`)}`,
    question: c.t("À quelle distance de O commence la raclette, en cm, et quelle distance parcourt ce bout intérieur, en cm ?", "How far from O does the blade start, in cm, and how far does that inner end travel, in cm?"),
    ...multi([["r", c.t("Distance à O (cm)", "Distance from O (cm)"), num(rr, { pit: [[R - rr, c.t("C'est la longueur de la raclette, pas sa distance à O.", "That is the length of the blade, not its distance from O.")]] })], ["l", c.t("Parcours (cm)", "Travel (cm)"), nq(arcI)]]),
    solution: [`${th}/360 × 22/7 × ${R}² = ${c.dec(full)}`, c.t(`Petit secteur : ${c.dec(full)} − ${c.dec(area)} = ${c.dec(small)}`, `Small sector: ${c.dec(full)} − ${c.dec(area)} = ${c.dec(small)}`), `r² = ${c.dec(small)} ÷ (${th}/360 × 22/7) = ${rr * rr}, r = ${rr}`, `${th}/360 × 2 × 22/7 × ${rr} = ${c.dec(arcI)}`], hints,
  };
};

/** Un chapeau de carnaval : un secteur roulé en cône. */
const chapeau: Case = (r, d, c) => {
  const k = r.int(1, 4), R = 7 * k, th = r.pick([90, 144, 180, 216, 270, 288]), arc = q(th * 44 * k, 360), br = q(th * 7 * k, 360), area = q(th * 154 * k * k, 360);
  const st = c.t(`Pour le carnaval, Sali découpe dans du carton un secteur de rayon ${R} cm et d'angle ${th}°, puis le roule en chapeau conique en joignant les deux bords droits. On prend π = 22/7.`, `For the carnival, Sali cuts a sector of radius ${R} cm and angle ${th}° out of cardboard and rolls it into a cone-shaped hat, joining the two straight edges. Take π = 22/7.`);
  const hints = [c.t("L'arc du secteur devient le cercle de l'ouverture du chapeau.", "The arc of the sector becomes the circle of the hat's opening.")];
  const s1 = `${th}/360 × 2 × 22/7 × ${R} = ${c.dec(arc)}`;
  if (d === 1) return { statement: st, question: c.t("Quelle est la longueur du bord circulaire de l'ouverture du chapeau, en cm ?", "What is the length of the circular edge of the hat's opening, in cm?"), input: "number", spec: nq(arc, [[44 * k, c.t(`C'est le cercle entier de rayon ${R} : prends la part angle ÷ 360.`, `That is the whole circle of radius ${R}: take the fraction angle ÷ 360.`)]]), solution: [c.t("Le bord de l'ouverture est l'arc du secteur.", "The edge of the opening is the arc of the sector."), s1], hints };
  const s2 = `r = ${c.dec(arc)} ÷ (2 × 22/7) = ${c.dec(br)}`;
  if (d === 2) return { statement: st, question: c.t("Quel est le rayon de l'ouverture du chapeau, en cm ?", "What is the radius of the hat's opening, in cm?"), input: "number", spec: nq(br, [[R, c.t("Le rayon du secteur devient la pente du chapeau, pas le rayon de l'ouverture.", "The radius of the sector becomes the slant of the hat, not the radius of the opening.")]]), solution: [s1, s2], hints };
  return { statement: st, question: c.t("Trouve le rayon de l'ouverture du chapeau, en cm, et l'aire de carton utilisée, en cm².", "Find the radius of the hat's opening, in cm, and the area of cardboard used, in cm²."), ...multi([["r", c.t("Rayon (cm)", "Radius (cm)"), nq(br)], ["a", c.t("Carton (cm²)", "Cardboard (cm²)"), nq(area, [[q(154 * k * k), c.t("C'est le disque entier.", "That is the whole disc.")]])]]), solution: [s1, s2, `${th}/360 × 22/7 × ${R}² = ${c.dec(area)}`], hints };
};

// ── Barycentre ──
/** Une balançoire à bascule. */
const bascule: Case = (r, d, c) => {
  const hints = [c.t("Équilibre : masse × distance au pivot est la même des deux côtés.", "Balance: mass × distance to the pivot is the same on both sides.")];
  if (d === 1) {
    for (;;) {
      const [a, b] = two(r, () => 5 * r.int(4, 10)), L = r.int(2, 5), AG = q(b * L, a + b); if (!fin(AG)) continue;
      return { statement: c.t(`Sur une balançoire à bascule d'un parc de Bafoussam, Amina (${a} kg) est assise au bout A et Brice (${b} kg) au bout B, avec AB = ${L} m. La planche est en équilibre sur son pivot G, barycentre de (A, ${a}) et (B, ${b}).`, `On a seesaw at a playground in Bafoussam, Amina (${a} kg) sits at end A and Brice (${b} kg) at end B, with AB = ${L} m. The plank balances on its pivot G, the barycentre of (A, ${a}) and (B, ${b}).`), question: c.t("À quelle distance AG du bout d'Amina doit être le pivot, en m ?", "How far from Amina's end must the pivot be (AG, in m)?"), input: "number", spec: nq(AG, [[q(a * L, a + b), c.t("Le pivot est plus près de l'enfant le plus lourd.", "The pivot is closer to the heavier child.")]]), solution: [`AG = ${b}/(${a} + ${b}) × AB`, `AG = ${b} × ${L} ÷ ${a + b} = ${c.dec(AG)}`], hints };
    }
  }
  if (d === 2) {
    for (;;) {
      const [a, b] = two(r, () => 5 * r.int(4, 10)), x = q(r.int(8, 25), 10), BG = x.mul(q(a, b)); if (!fin(BG)) continue;
      return { statement: c.t(`Sur une balançoire à bascule d'un parc de Bafoussam, le pivot G est fixe. Amina (${a} kg) s'assoit en A, à ${c.dec(x)} m de G ; Brice (${b} kg) s'assoit en B, de l'autre côté. La planche est en équilibre quand G est le barycentre de (A, ${a}) et (B, ${b}).`, `On a seesaw at a playground in Bafoussam, the pivot G is fixed. Amina (${a} kg) sits at A, ${c.dec(x)} m from G; Brice (${b} kg) sits at B, on the other side. The plank balances when G is the barycentre of (A, ${a}) and (B, ${b}).`), question: c.t("À quelle distance de G doit s'asseoir Brice, en m ?", "How far from G must Brice sit, in m?"), input: "number", spec: nq(BG, [[x.mul(q(b, a)), c.t("Le rapport est à l'envers : le plus léger s'assoit plus loin.", "The ratio is upside down: the lighter child sits farther away.")]]), solution: [`${a} × ${c.dec(x)} = ${b} × BG`, `BG = ${c.dec(x.mul(q(a)))} ÷ ${b} = ${c.dec(BG)}`], hints };
    }
  }
  for (;;) {
    const a = 5 * r.int(4, 10), b = 5 * r.int(4, 10), cc = 5 * r.int(4, 10), L = r.int(3, 6), p = q(r.int(5, 10 * L - 5), 10), num1 = p.mul(q(b)).add(q(cc * L)), G = num1.div(q(a + b + cc)); if (!fin(G)) continue;
    return { statement: c.t(`Une planche d'équilibre d'un parc de Bafoussam est graduée de 0 m à ${L} m. Trois enfants s'y assoient : ${a} kg au repère 0, ${b} kg au repère ${c.dec(p)} m et ${cc} kg au repère ${L} m. La planche est en équilibre sur son pivot G, barycentre des trois enfants affectés de leurs masses.`, `A balance plank at a playground in Bafoussam has marks from 0 m to ${L} m. Three children sit on it: ${a} kg at the mark 0, ${b} kg at the mark ${c.dec(p)} m and ${cc} kg at the mark ${L} m. The plank balances on its pivot G, the barycentre of the three children with their masses.`), question: c.t("À quel repère doit être le pivot, en m ?", "At which mark must the pivot be, in m?"), input: "number", spec: nq(G, [[p.add(q(L)).div(q(3)), c.t("Les enfants n'ont pas la même masse : la moyenne doit être pondérée.", "The children do not have the same mass: the mean must be weighted.")]]), solution: [`(${a} × 0 + ${b} × ${c.dec(p)} + ${cc} × ${L}) ÷ (${a} + ${b} + ${cc})`, `${c.dec(num1)} ÷ ${a + b + cc} = ${c.dec(G)}`], hints: [c.t("Position de G : moyenne des positions pondérée par les masses.", "Position of G: mean of the positions weighted by the masses.")] };
  }
};

/** Le nouveau marché, au barycentre des villages pondérés par leur population. */
const marche: Case = (r, d, c) => {
  const pt = () => [r.int(-6, 6), r.int(-6, 6)] as const;
  const hints = [c.t("Coordonnées de G : moyenne des coordonnées pondérée par les populations.", "Coordinates of G: mean of the coordinates weighted by the populations.")];
  const head = c.t("Sur la carte quadrillée d'un arrondissement de l'Ouest,", "On the grid map of a district in the West region,");
  if (d === 3) {
    for (;;) {
      const P = [pt(), pt(), pt()], w = [r.int(1, 6), r.int(1, 6), r.int(1, 6)], S = w[0]! + w[1]! + w[2]!;
      const sx = P.reduce((s, p, i) => s + w[i]! * p[0], 0), sy = P.reduce((s, p, i) => s + w[i]! * p[1], 0);
      if (sx % S || sy % S || new Set(P.map((p) => p.join())).size < 3) continue;
      const [A, B, C] = P as [readonly [number, number], readonly [number, number], readonly [number, number]];
      return { statement: c.t(`${head} les villages A${V2(...A)}, B${V2(...B)} et C${V2(...C)} ont ${w[0]}, ${w[1]} et ${w[2]} milliers d'habitants. Le nouveau marché G est le barycentre de (A, ${w[0]}), (B, ${w[1]}) et (C, ${w[2]}).`, `${head} villages A${V2(...A)}, B${V2(...B)} and C${V2(...C)} have ${w[0]}, ${w[1]} and ${w[2]} thousand people. The new market G is the barycentre of (A, ${w[0]}), (B, ${w[1]}) and (C, ${w[2]}).`), question: c.t("Trouve les coordonnées de G.", "Find the coordinates of G."), ...multi([["x", "x", num(sx / S, { pit: [[q(A[0] + B[0] + C[0], 3), c.t("Les villages n'ont pas le même poids.", "The villages do not have the same weight.")]] })], ["y", "y", num(sy / S)]]), solution: [`x = ${z(sx)} ÷ ${S} = ${z(sx / S)}`, `y = ${z(sy)} ÷ ${S} = ${z(sy / S)}`], hints };
    }
  }
  for (;;) {
    const A = pt(), B = pt(), p = r.int(1, 6), s = r.int(1, 6), S = p + s, gx = p * A[0] + s * B[0], gy = p * A[1] + s * B[1];
    if (gx % S || gy % S || (A[0] === B[0] && A[1] === B[1]) || p === s) continue;
    const G = [gx / S, gy / S] as const;
    if (d === 1) return { statement: c.t(`${head} le village A${V2(...A)} a ${p} milliers d'habitants et le village B${V2(...B)} en a ${s} milliers. Le nouveau marché G est le barycentre de (A, ${p}) et (B, ${s}).`, `${head} village A${V2(...A)} has ${p} thousand people and village B${V2(...B)} has ${s} thousand. The new market G is the barycentre of (A, ${p}) and (B, ${s}).`), question: c.t("Trouve les coordonnées de G.", "Find the coordinates of G."), ...multi([["x", "x", num(G[0], { pit: [[q(A[0] + B[0], 2), c.t("Ce serait le milieu : ici les poids sont différents.", "That would be the midpoint: here the weights are different.")]] })], ["y", "y", num(G[1])]]), solution: [`x = (${p} × ${pz(A[0])} + ${s} × ${pz(B[0])}) ÷ ${S} = ${z(G[0])}`, `y = (${p} × ${pz(A[1])} + ${s} × ${pz(B[1])}) ÷ ${S} = ${z(G[1])}`], hints };
    return { statement: c.t(`${head} le village A${V2(...A)} a ${p} milliers d'habitants. Le nouveau marché G${V2(...G)} est le barycentre de (A, ${p}) et d'un village B de ${s} milliers d'habitants.`, `${head} village A${V2(...A)} has ${p} thousand people. The new market G${V2(...G)} is the barycentre of (A, ${p}) and of a village B with ${s} thousand people.`), question: c.t("Trouve les coordonnées du village B.", "Find the coordinates of village B."), ...multi([["x", "x", num(B[0], { pit: [[2 * G[0] - A[0], c.t("Ce serait le symétrique de A par rapport à G : les poids sont différents.", "That would be the reflection of A in G: the weights are different.")]] })], ["y", "y", num(B[1])]]), solution: [`${S} × G = ${p} × A + ${s} × B`, `x_B = (${S} × ${pz(G[0])} − ${p} × ${pz(A[0])}) ÷ ${s} = ${z(B[0])}`, `y_B = (${S} × ${pz(G[1])} − ${p} × ${pz(A[1])}) ÷ ${s} = ${z(B[1])}`], hints };
  }
};

/** Deux arrêts de bus et une relation vectorielle. */
const arrets: Case = (r, d, c) => {
  const head = c.t("Sur une route droite, A et B sont deux arrêts de bus.", "On a straight road, A and B are two bus stops.");
  const hints = [c.t("aGA⃗ + bGB⃗ = 0⃗ donne AG⃗ = b/(a + b) × AB⃗.", "aGA⃗ + bGB⃗ = 0⃗ gives AG⃗ = b/(a + b) × AB⃗.")];
  if (d < 3) {
    let a = 1, b = 1;
    do { a = r.int(1, 6); b = d === 1 ? r.int(1, 6) : -r.int(1, 6); if (d === 2 && r.pick([true, false])) [a, b] = [b, a]; } while (a + b === 0 || a === b);
    const cf = (w: number) => (w === 1 ? "" : w === -1 ? "−" : `${z(w)} `), k = q(b, a + b), co = (w: number) => (Math.abs(w) === 1 ? "" : `${Math.abs(w)} `), rel = `${a < 0 ? "−" : ""}${co(a)}GA⃗ ${b < 0 ? "−" : "+"} ${co(b)}GB⃗ = 0⃗`;
    return { statement: `${head} ${c.t(`Le kiosque G vérifie ${rel}.`, `The kiosk G satisfies ${rel}.`)}`, question: c.t("Le point G vérifie AG⃗ = k AB⃗. Combien vaut k ?", "The point G satisfies AG⃗ = k AB⃗. What is k?"), input: "number", spec: nq(k, [[q(a, a + b), c.t("C'est le poids de B qui va en haut de la fraction, pas celui de A.", "The weight of B goes on top of the fraction, not the weight of A.")]]), solution: [`${a < 0 ? "−" : ""}${co(a)}GA⃗ ${b < 0 ? "−" : "+"} ${co(b)}(GA⃗ + AB⃗) = 0⃗`, `${cf(a + b)}AG⃗ = ${cf(b)}AB⃗`, `k = ${formatQ(k)}`], hints };
  }
  const k = r.pick([q(1, 3), q(2, 3), q(1, 4), q(3, 4), q(2, 5), q(3, 2), q(-1, 2), q(4, 3)]), n = Number(k.d) * r.int(1, 3), beta = Number(k.mul(q(n)).n), alpha = n - beta;
  return { statement: `${head} ${c.t(`Le kiosque G est sur la droite (AB), avec AG⃗ = ${formatQ(k)} AB⃗. G est le barycentre de (A, α) et (B, β), avec α + β = ${n}.`, `The kiosk G is on the line (AB), with AG⃗ = ${formatQ(k)} AB⃗. G is the barycentre of (A, α) and (B, β), with α + β = ${n}.`)}`, question: c.t("Trouve α et β.", "Find α and β."), ...multi([["a", "α", num(alpha, { pit: [[beta, c.t("C'est β : le coefficient k va avec B.", "That is β: the factor k goes with B.")]] })], ["b", "β", num(beta)]]), solution: [`β/(α + β) = ${formatQ(k)}`, `β = ${formatQ(k)} × ${n} = ${z(beta)}`, `α = ${n} − ${pz(beta)} = ${z(alpha)}`], hints };
};

/** Le jardin de l'école : réduction d'une somme de vecteurs, ligne de niveau. */
const jardinEcole: Case = (r, d, c) => {
  for (;;) {
    const [a, b] = two(r, () => r.int(1, 6)), L = r.int(3, 12), C = r.int(6, 40), rad = q(C, a + b), AG = q(b * L, a + b);
    if (!fin(rad) || !fin(AG)) continue;
    const head = c.t(`Dans le jardin de l'école, deux piquets A et B sont à ${L} m l'un de l'autre.`, `In a school garden, two stakes A and B are ${L} m apart.`);
    const hints = [c.t(`Pour tout point M : ${a}MA⃗ + ${b}MB⃗ = (${a} + ${b})MG⃗, où G est le barycentre.`, `For every point M: ${a}MA⃗ + ${b}MB⃗ = (${a} + ${b})MG⃗, where G is the barycentre.`)];
    const circ = c.t(`Le jardinier marque tous les points M tels que ‖${a}MA⃗ + ${b}MB⃗‖ = ${C} m ; ils forment un cercle.`, `The gardener marks every point M such that ‖${a}MA⃗ + ${b}MB⃗‖ = ${C} m; these points form a circle.`);
    if (d === 1) return { statement: head, question: c.t(`Pour tout point M, ${a}MA⃗ + ${b}MB⃗ = k MG⃗, où G est le barycentre de (A, ${a}) et (B, ${b}). Combien vaut k ?`, `For every point M, ${a}MA⃗ + ${b}MB⃗ = k MG⃗, where G is the barycentre of (A, ${a}) and (B, ${b}). What is k?`), input: "number", spec: num(a + b, { pit: [[a * b, c.t("On additionne les coefficients, on ne les multiplie pas.", "Add the weights; do not multiply them.")], [Math.abs(a - b), c.t("On additionne les coefficients.", "Add the weights.")]] }), solution: [`${a}(MG⃗ + GA⃗) + ${b}(MG⃗ + GB⃗) = ${a + b}MG⃗ + ${a}GA⃗ + ${b}GB⃗`, `${a}GA⃗ + ${b}GB⃗ = 0⃗, k = ${a + b}`], hints };
    if (d === 2) return { statement: `${head} ${circ}`, question: c.t("Quel est le rayon de ce cercle, en m ?", "What is the radius of this circle, in m?"), input: "number", spec: nq(rad, [[C, c.t(`${a}MA⃗ + ${b}MB⃗ = ${a + b}MG⃗ : divise par ${a + b}.`, `${a}MA⃗ + ${b}MB⃗ = ${a + b}MG⃗: divide by ${a + b}.`)]]), solution: [`‖${a + b}MG⃗‖ = ${C}`, `MG = ${C} ÷ ${a + b} = ${c.dec(rad)}`], hints };
    return { statement: `${head} ${circ}`, question: c.t("Trouve AG, où G est le centre du cercle, et le rayon du cercle, en m.", "Find AG, where G is the centre of the circle, and the radius of the circle, in m."), ...multi([["g", "AG", nq(AG, [[q(a * L, a + b), c.t("G est plus près du point qui a le plus grand coefficient.", "G is closer to the point with the larger weight.")]])], ["r", c.t("Rayon (m)", "Radius (m)"), nq(rad)]]), solution: [`AG = ${b}/${a + b} × ${L} = ${c.dec(AG)}`, `MG = ${C} ÷ ${a + b} = ${c.dec(rad)}`], hints };
  }
};

export const SITU_3 = {
  "situ-volume": situ("volume", [silo, tente, boule, piscine]),
  "situ-homothetie": situ("homothetie", [lampe, photo, plan, route]),
  "situ-droites-remarquables": situ("droites-remarquables", [charpente, enseigne, puits, tableRonde]),
  "situ-positions-espace": situ("positions-espace", [halle, drapeau, toit, cubeFil]),
  "situ-reduction": situ("reduction", [verre, monument, maquette, cornet]),
  "situ-thales": situ("thales", [rampe, ombre, etagere, fleuve]),
  "situ-angle-cercle": situ("angle-cercle", [stade, caseRonde, horloge, jardin]),
  "situ-trigo-rapport": situ("trigo-rapport", [echelle, elevation, pente, cerfVolant]),
  "situ-arc-secteur": situ("arc-secteur", [balancier, gateau, essuie, chapeau]),
  "situ-barycentre": situ("barycentre", [bascule, marche, arrets, jardinEcole]),
} as const;
