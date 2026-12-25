/** Physique : chaque loi ne s'applique que si toutes ses données sont trouvées sans ambiguïté. */
import type { Competence } from "../lexique";
import type { Corrige, Solveur, Sujet } from "../extraire";
import { type Cherche, type Dim, type Grandeur, chiffres, grandeurs, prendre } from "./grandeurs";

type Loi = {
  c: Competence;
  /** Ce que la question demande. */
  q: RegExp;
  /** Contexte indispensable, et contexte qui interdit la loi. */
  si?: RegExp; sauf?: RegExp;
  d: Record<string, Cherche>;
  f: (x: Record<string, number>) => number;
  /** Symbole, relation écrite, unité. */
  r: string; loi: string; u: string;
  /** Unité d'affichage : [facteur, nom]. */
  aff?: readonly [number, string];
  note?: readonly [string, string];
  /** Refuse un résultat absurde. */
  ok?: (v: number, x: Record<string, number>) => boolean;
};
const g: Cherche = { dim: ["g", "acc"], sym: /^g(_0)?$/, mots: /(g ?= ?|pesanteur|gravity)$/ };
const masse: Cherche = { dim: "kg", sym: /^[mM]$/, mots: /(masse|mass|pese)/ };
const D2R = Math.PI / 180;

const LOIS: readonly Loi[] = [
  // Mécanique
  { c: "p-poids", q: /(\bpoids\b|\bweight\b)/, sauf: /(plan incline|poussee|archimede|masse du|find the mass)/, d: { m: masse, g }, f: (x) => x.m! * x.g!, r: "P", loi: "P = m × g", u: "N" },
  { c: "p-equilibre-2", q: /tension (du|de la|dans le|in the|of the) (fil|cable|corde|string|rope|ressort|spring)/, si: /(vertical|pend|suspendu|hang|immobile|equilibre)/, sauf: /(incline|angle|deux fils|corde vibrante|accelere|poulie|eau|water)/, d: { m: masse, g }, f: (x) => x.m! * x.g!, r: "T", loi: "T = P = m × g", u: "N", note: ["Le solide est immobile, soumis à deux forces : son poids et la tension du fil. Elles ont la même valeur.", "The object is at rest under two forces, its weight and the tension: they are equal."] },
  { c: "p-masse-volumique", q: /(masse volumique|density)(?! of (water|the liquid))/, sauf: /(poussee|flott|float|relative|par rapport|pression)/, d: { m: masse, V: { dim: "m3" } }, f: (x) => x.m! / x.V!, r: "ρ", loi: "ρ = m ÷ V", u: "kg/m³" },
  { c: "p-pression-liquide", q: /(pression|pressure)/, si: /(profondeur|depth|fond|bottom|hauteur d'eau|liquide|liquid)/, sauf: /(force|presse|atmospher|totale|total|gaz|gas|difference)/, d: { r: { dim: "kg/m3" }, g, h: { dim: "m", mots: /(profondeur|depth|hauteur|height)/ } }, f: (x) => x.r! * x.g! * x.h!, r: "p", loi: "p = ρ × g × h", u: "Pa" },
  { c: "p-pression", q: /(pression|pressure)/, sauf: /(profondeur|depth|liquid|gaz|gas|piston|greatest|maxim|minim|atmosph)/, d: { F: { dim: "N" }, S: { dim: "m2" } }, f: (x) => x.F! / x.S!, r: "p", loi: "p = F ÷ S", u: "Pa" },
  { c: "p-pression", q: /(pression|pressure)/, sauf: /(profondeur|depth|liquid|gaz|gas|piston|greatest|maxim|minim|atmosph)/, d: { m: masse, g, S: { dim: "m2" } }, f: (x) => (x.m! * x.g!) / x.S!, r: "p", loi: "p = m × g ÷ S", u: "Pa" },
  { c: "p-archimede", q: /(poussee|upthrust)/, si: /(immerg|plong|submerged|totalement|fully)/, sauf: /(poids apparent|apparent weight|partiel)/, d: { r: { dim: "kg/m3", mots: /(eau|liquide|water|liquid|huile|alcool|mercure)/ }, V: { dim: "m3" }, g }, f: (x) => x.r! * x.V! * x.g!, r: "F", loi: "F = ρ(liquide) × V × g", u: "N" },
  { c: "p-hooke", q: /(raideur|spring constant|constante du ressort)/, d: { F: { dim: "N" }, x: { dim: "m", mots: /(allonge|extension|stretch|s'allonge)/ } }, f: (x) => x.F! / x.x!, r: "k", loi: "k = F ÷ x", u: "N/m" },
  { c: "p-hooke", q: /(allongement|extension)/, sauf: /graph/, d: { F: { dim: "N" }, k: { dim: "N/m" } }, f: (x) => x.F! / x.k!, r: "x", loi: "x = F ÷ k", u: "cm", aff: [100, "cm"] },
  { c: "p-vitesse", q: /(vitesse moyenne|average speed)/, sauf: /(aller|retour|puis|then|instant)/, d: { d: { dim: "m" }, t: { dim: "s" } }, f: (x) => x.d! / x.t!, r: "v", loi: "v = d ÷ t", u: "m/s" },
  { c: "p-vitesse", q: /(quelle distance|distance parcourue|how far|distance travelled|distance covered)/, si: /(vitesse constante|uniforme|constant speed|uniform (speed|velocity)|vitesse moyenne|average speed)/, sauf: /(accelerat|accelere|frein|total)/, d: { v: { dim: "vit" }, t: { dim: "s" } }, f: (x) => x.v! * x.t!, r: "d", loi: "d = v × t", u: "m" },
  { c: "p-mrua", q: /(acceleration)/, si: /(part du repos|sans vitesse initiale|from rest|starts? from rest)/, sauf: /(force|frottement|incline|angul|centripet|normale|pesanteur|tension|resultant|brought|then)/, d: { v: { dim: "vit" }, t: { dim: "s" } }, f: (x) => x.v! / x.t!, r: "a", loi: "a = (v − v₀) ÷ t", u: "m/s²", note: ["La vitesse de départ est nulle.", "The initial speed is zero."] },
  { c: "p-newton-calcul", q: /(acceleration)/, sauf: /(frottement|incline|friction|angul|centripet|normale|tension|part du repos|from rest)/, d: { F: { dim: "N" }, m: masse }, f: (x) => x.F! / x.m!, r: "a", loi: "a = F ÷ m", u: "m/s²" },
  { c: "p-newton2", q: /(resultante|resultant force|force motrice|\bforce\b)/, si: /acceler/, sauf: /(frottement|incline|friction|centripet|vitesse de|electri|laplace|pesanteur|tension)/, d: { m: masse, a: { dim: "acc", sym: /^a$/, mots: /accelerat/ } }, f: (x) => x.m! * x.a!, r: "F", loi: "F = m × a", u: "N" },
  { c: "p-qdm", q: /(quantite de mouvement|momentum)/, sauf: /(apres|after|choc|conserv|systeme|total|principe|principle|variation|change)/, d: { m: masse, v: { dim: "vit" } }, f: (x) => x.m! * x.v!, r: "p", loi: "p = m × v", u: "kg·m/s" },
  { c: "p-energie-cinetique", q: /(energie cinetique|kinetic energy)/, sauf: /(theoreme|theorem|enonc|state|variation|rotation|electron|definir|max|expression|loss|perte)/, d: { m: masse, v: { dim: "vit" } }, f: (x) => 0.5 * x.m! * x.v! ** 2, r: "Ec", loi: "Ec = ½ × m × v²", u: "J" },
  { c: "p-energie-potentielle", q: /(energie potentielle|potential energy)/, sauf: /(elastique|elastic|ressort|electr|gravitationnelle|variation|definir)/, d: { m: masse, g, h: { dim: "m", mots: /(hauteur|height|altitude|high)/, apres: /(du sol|de haut|above|high)/ } }, f: (x) => x.m! * x.g! * x.h!, r: "Epp", loi: "Epp = m × g × h", u: "J" },
  { c: "p-energie-ressort", q: /(energie potentielle elastique|elastic potential energy|energy stored in the spring)/, d: { k: { dim: "N/m" }, x: { dim: "m", mots: /(allong|comprim|etir|extension|compress|stretch)/ } }, f: (x) => 0.5 * x.k! * x.x! ** 2, r: "Epe", loi: "Epe = ½ × k × x²", u: "J" },
  { c: "p-energie-cinetique", q: /(force de frottement|frottements|friction)/, si: /(sans vitesse|from rest)/, d: { m: masse, g, h: { dim: "m", mots: /(hauteur|height|sommet|haut)/, apres: /(du sol|de haut|above|high)/ }, v: { dim: "vit" }, L: { dim: "m", mots: /(long (de|of)|longueur|length)[^\d]{0,10}$/, apres: /^\s*(de long|long)/ } }, f: (x) => (x.m! * x.g! * x.h! - 0.5 * x.m! * x.v! ** 2) / x.L!, r: "f", loi: "f = (m × g × h − ½ × m × v²) ÷ L", u: "N", note: ["Théorème de l'énergie cinétique : le travail du poids moins celui des frottements donne ½·m·v².", "Work-energy theorem: work of the weight minus work of friction equals ½·m·v²."], ok: (v, x) => v > 0 && x.L! >= x.h! },
  { c: "e-bilan-generateur", q: /(rendement|efficiency)/, si: /(pile|generateur|cell|battery)/, sauf: /(transform|moteur|motor)/, d: { U: { dim: "V", sym: /^U$/ }, E: { dim: "V", sym: /^E$/ } }, f: (x) => (100 * x.U!) / x.E!, r: "η", loi: "η = U ÷ E", u: "%", ok: (v, x) => v < 100 && x.U !== x.E },
  { c: "p-energie-mecanique", q: /(vitesse|speed|velocity).*(sol|bas|ground|bottom|arriv|impact|reach|strik|hit)/, si: /(sans vitesse|lach|from rest|dropped|released|chute libre)/, sauf: /(frottement|friction|temps|time|incline|moyenne|average)/, d: { g, h: { dim: "m", mots: /(hauteur|height|haut|altitude)/, apres: /(du sol|de haut|above|high)/ } }, f: (x) => Math.sqrt(2 * x.g! * x.h!), r: "v", loi: "v = √(2 × g × h)", u: "m/s", note: ["L'énergie mécanique se conserve : m·g·h = ½·m·v².", "Mechanical energy is conserved: m·g·h = ½·m·v²."] },
  { c: "p-chute", q: /(duree|temps|time|how long)(?!.*(bouilloire|chauff|kettle|heat|marche))/, si: /(chute libre|sans vitesse|lach|from rest|dropped)/, sauf: /(incline|frottement|vitesse initiale)/, d: { g, h: { dim: "m", mots: /(hauteur|height|haut)/, apres: /(du sol|de haut|above|high)/ } }, f: (x) => Math.sqrt((2 * x.h!) / x.g!), r: "t", loi: "t = √(2h ÷ g)", u: "s" },
  { c: "p-puissance", q: /(puissance|power)/, sauf: /(electri|lampe|lamp|rated|nominale|tension|frottement|efficien|rendement|lens|vergence)/, d: { W: { dim: "J" }, t: { dim: "s" } }, f: (x) => x.W! / x.t!, r: "P", loi: "P = W ÷ t", u: "W" },
  { c: "p-puissance", q: /(puissance|power)/, si: /(souleve|monte|lift|raise|pompe|grue|crane|climb)/, sauf: /(electri|rendement|efficien)/, d: { m: masse, g, h: { dim: "m" }, t: { dim: "s" } }, f: (x) => (x.m! * x.g! * x.h!) / x.t!, r: "P", loi: "P = m × g × h ÷ t", u: "W" },
  { c: "p-travail", q: /(\btravail\b|work done)/, sauf: /(frottement|friction|extraction|poids|weight|resistant|total|moteur electrique)/, d: { F: { dim: "N" }, d: { dim: "m" }, a: { dim: "deg" } }, f: (x) => x.F! * x.d! * Math.cos(x.a! * D2R), r: "W", loi: "W = F × d × cos α", u: "J" },
  { c: "p-travail", q: /(\btravail\b|work done)/, sauf: /(frottement|friction|extraction|poids|weight|resistant|total|angle|incline|moteur electrique|°)/, d: { F: { dim: "N" }, d: { dim: "m" } }, f: (x) => x.F! * x.d!, r: "W", loi: "W = F × d", u: "J", note: ["La force a la direction et le sens du déplacement.", "The force acts along the displacement."] },
  { c: "p-moment", q: /\bmoment\b/, sauf: /(couple|resultant|inertie|somme|total|principle|enonc)/, d: { F: { dim: "N" }, d: { dim: "m" } }, f: (x) => x.F! * x.d!, r: "M", loi: "M = F × d", u: "N·m" },
  { c: "p-oscillateur", q: /(periode (propre)?|period\b|time of one oscillation)/, si: /(ressort|spring)/, sauf: /(radioact|frequence de|graph|courbe)/, d: { m: masse, k: { dim: "N/m" } }, f: (x) => 2 * Math.PI * Math.sqrt(x.m! / x.k!), r: "T₀", loi: "T₀ = 2π × √(m ÷ k)", u: "s" },
  { c: "p-oscillateur-energie", q: /(vitesse).*(passe|repasse|maximale|position d'equilibre)|maximum speed/, si: /(ressort|spring).*/s, d: { m: masse, k: { dim: "N/m" }, x: { dim: "m", mots: /(ecarte|deplace|allonge|amplitude|comprim|displac|pulled)/ } }, f: (x) => x.x! * Math.sqrt(x.k! / x.m!), r: "v", loi: "v = x_m × √(k ÷ m)", u: "m/s", note: ["L'énergie mécanique se conserve : ½·k·x_m² = ½·m·v².", "Mechanical energy is conserved: ½·k·x_m² = ½·m·v²."] },
  { c: "p-pendule", q: /(periode|period\b)/, si: /(pendule simple|simple pendulum|pendule de longueur)/, d: { l: { dim: "m", mots: /(longueur|length|long)/ }, g }, f: (x) => 2 * Math.PI * Math.sqrt(x.l! / x.g!), r: "T", loi: "T = 2π × √(l ÷ g)", u: "s" },
  { c: "p-projectile-portee", q: /(portee|\brange\b|distance .*(retombe|sol|touche)|horizontal distance)/, si: /(angle|°)/, sauf: /(falaise|cliff|table|hauteur de|du haut|balcon|immeuble)/, d: { v: { dim: "vit" }, a: { dim: "deg" }, g }, f: (x) => (x.v! ** 2 * Math.sin(2 * x.a! * D2R)) / x.g!, r: "OP", loi: "OP = v₀² × sin(2α) ÷ g", u: "m" },
  { c: "p-projectile-portee", q: /(fleche|(altitude|hauteur) maximale|maximum height|greatest height|point le plus haut)/, si: /(angle|°)/, d: { v: { dim: "vit" }, a: { dim: "deg" }, g }, f: (x) => (x.v! * Math.sin(x.a! * D2R)) ** 2 / (2 * x.g!), r: "h", loi: "h = v₀² × sin²α ÷ (2g)", u: "m" },
  { c: "p-centripete", q: /(force centripete|centripetal force)/, d: { m: masse, v: { dim: "vit" }, R: { dim: "m", mots: /(rayon|radius)/ } }, f: (x) => (x.m! * x.v! ** 2) / x.R!, r: "F", loi: "F = m × v² ÷ R", u: "N" },
  { c: "p-centripete", q: /(acceleration (normale|centripete)|centripetal acceleration)/, d: { v: { dim: "vit" }, R: { dim: "m", mots: /(rayon|radius)/ } }, f: (x) => x.v! ** 2 / x.R!, r: "a", loi: "a = v² ÷ R", u: "m/s²" },
  { c: "p-angulaire", q: /(vitesse angulaire|angular (speed|velocity))/, d: { n: { dim: "tr/min" } }, f: (x) => (x.n! * 2 * Math.PI) / 60, r: "ω", loi: "ω = 2π × n ÷ 60", u: "rad/s" },
  // Électricité
  { c: "e-ohm", q: /(tension|difference of potential|potential difference|\bp\.?d\b|voltage)/, sauf: /(pile|generateur|cell|battery|fil|corde|transform|plaque|resistances|maximale|\bed\b|electromotrice)/, d: { R: { dim: "ohm" }, I: { dim: "A" } }, f: (x) => x.R! * x.I!, r: "U", loi: "U = R × I", u: "V" },
  { c: "e-ohm", q: /(intensite|current)/, sauf: /(pile|generateur|cell|battery|puissance|branche|chaque|parallel|derivation|serie|series|induit|transform|resistance interne|internal)/, d: { U: { dim: "V" }, R: { dim: "ohm" } }, f: (x) => x.U! / x.R!, r: "I", loi: "I = U ÷ R", u: "A" },
  { c: "e-ohm", q: /(resistance)/, sauf: /(interne|internal|equivalent|effective|combined|total|couleur|anneau|lampe|puissance|rated|resistivite)/, d: { U: { dim: "V" }, I: { dim: "A" } }, f: (x) => x.U! / x.I!, r: "R", loi: "R = U ÷ I", u: "Ω" },
  { c: "e-generateur", q: /(tension|d\.?d\.?p|difference de potentiel|terminal|potential difference).*(pile|generateur|cell|battery)/, sauf: /(vide|open)/, d: { E: { dim: "V", sym: /^E$/, mots: /(f\.?e\.?m|e\.?m\.?f|electromotrice)/ }, r: { dim: "ohm", sym: /^r$/, mots: /(interne|internal)/ }, I: { dim: "A" } }, f: (x) => x.E! - x.r! * x.I!, r: "U", loi: "U = E − r × I", u: "V" },
  { c: "e-generateur", q: /(intensite|current)/, sauf: /(court-circuit|short)/, d: { E: { dim: "V", sym: /^E$/, mots: /(f\.?e\.?m|e\.?m\.?f|electromotrice)/ }, r: { dim: "ohm", sym: /^r$/, mots: /(interne|internal)/ }, R: { dim: "ohm", sym: /^R$/, mots: /(conducteur|resistor|resistance [rR]\b)/, sauf: /(interne|internal)/ } }, f: (x) => x.E! / (x.R! + x.r!), r: "I", loi: "I = E ÷ (R + r)", u: "A", note: ["Loi de Pouillet pour un circuit série.", "Ohm's law for the whole series circuit."], ok: (_, x) => x.R !== x.r },
  { c: "e-joule", q: /(chaleur|energie (dissipee|degagee|calorifique|thermique)|effet joule|heat (produced|dissipated|energy))/, sauf: /(eau|water|massique|specific)/, d: { R: { dim: "ohm", sym: /^R$/, mots: /(conducteur|resistor|resistance)/, sauf: /(interne|internal)/ }, I: { dim: "A" }, t: { dim: "s" } }, f: (x) => x.R! * x.I! ** 2 * x.t!, r: "W", loi: "W = R × I² × t", u: "J" },
  { c: "e-energie", q: /(puissance|power)/, sauf: /(transform|efficace|rendement|facteur|moteur|lens|joule|dissip|mecanique)/, d: { U: { dim: "V" }, I: { dim: "A" } }, f: (x) => x.U! * x.I!, r: "P", loi: "P = U × I", u: "W" },
  { c: "e-energie", q: /(intensite|current)/, sauf: /(transform|mains|efficace|rendement|facteur|fusible|fuse)/, d: { P: { dim: "W" }, U: { dim: "V" } }, f: (x) => x.P! / x.U!, r: "I", loi: "I = P ÷ U", u: "A" },
  { c: "e-energie", q: /(energie (electrique )?(consommee|recue|transformee)|energy (consumed|used)|electrical energy)/, sauf: /(chaque|each|\d ?(lampes|lamps|appareils)|mois|month|jours|days|cout|cost|facture)/, d: { P: { dim: "W" }, t: { dim: "s" } }, f: (x) => (x.P! * x.t!) / 3.6e6, r: "E", loi: "E = P × t", u: "kWh", note: ["Avec P en kW et t en heures, E est en kWh.", "With P in kW and t in hours, E is in kWh."] },
  { c: "e-champ-calcul", q: /(champ electrique|champ electrostatique|electric field)/, si: /(plaque|armature|plate)/, d: { U: { dim: "V" }, d: { dim: "m", mots: /(distant|separ|ecart|apart|distance)/ } }, f: (x) => x.U! / x.d!, r: "E", loi: "E = U ÷ d", u: "V/m" },
  { c: "e-condensateur", q: /(\bcharge\b)/, si: /(condensateur|capacitor)/, sauf: /(constante de temps|courbe|energie|duree)/, d: { C: { dim: "F" }, U: { dim: "V" } }, f: (x) => x.C! * x.U!, r: "Q", loi: "Q = C × U", u: "C" },
  { c: "e-condensateur", q: /(energie|energy)/, si: /(condensateur|capacitor)/, d: { C: { dim: "F" }, U: { dim: "V" } }, f: (x) => 0.5 * x.C! * x.U! ** 2, r: "E", loi: "E = ½ × C × U²", u: "J" },
  { c: "e-rc", q: /(constante de temps|time constant)/, d: { R: { dim: "ohm" }, C: { dim: "F" } }, f: (x) => x.R! * x.C!, r: "τ", loi: "τ = R × C", u: "s" },
  { c: "e-laplace-calcul", q: /(force de laplace|\bforce\b)/, si: /(champ magnetique|magnetic field)/, sauf: /(induit|electromotrice|particule|proton|electron|°)/, d: { B: { dim: "T" }, I: { dim: "A" }, l: { dim: "m" } }, f: (x) => x.B! * x.I! * x.l!, r: "F", loi: "F = B × I × l", u: "N", note: ["Le conducteur est perpendiculaire au champ.", "The conductor is perpendicular to the field."] },
  { c: "e-efficace", q: /(valeur efficace|tension efficace|r\.?m\.?s)/, sauf: /intensite/, d: { U: { dim: "V", mots: /(maximale|crete|peak|max)/ } }, f: (x) => x.U! / Math.SQRT2, r: "U", loi: "U = Um ÷ √2", u: "V" },
  { c: "e-alternatif", q: /(frequence|frequency)/, sauf: /(photon|seuil|corde|onde|wave|rotation|oscill)/, d: { T: { dim: "s", sym: /^T$/, mots: /period/ } }, f: (x) => 1 / x.T!, r: "f", loi: "f = 1 ÷ T", u: "Hz" },
  // Optique et ondes
  { c: "o-vergence", q: /(vergence|power of the lens)/, sauf: /(equivalen|accol|combin)/, d: { f: { dim: "m", sym: /^(f'?|OF'?)$/, mots: /(focale|focal length)/ } }, f: (x) => 1 / x.f!, r: "C", loi: "C = 1 ÷ f'", u: "δ" },
  { c: "o-vergence", q: /(distance focale|focal length)/, d: { C: { dim: "delta" } }, f: (x) => 1 / x.C!, r: "f'", loi: "f' = 1 ÷ C", u: "cm", aff: [100, "cm"] },
  { c: "w-celerite", q: /(longueur d'onde|wavelength)/, sauf: /(photon|fente|slit|interfrange|frange|transition|electron|seuil)/, d: { v: { dim: "vit" }, f: { dim: "Hz" } }, f: (x) => x.v! / x.f!, r: "λ", loi: "λ = v ÷ f", u: "m" },
  { c: "w-celerite", q: /(celerite|vitesse|speed)/, si: /(onde|wave|vibr)/, sauf: /(moyenne|echo|lumiere dans)/, d: { l: { dim: "m", sym: /^λ$/, mots: /(longueur d'onde|wavelength)/ }, f: { dim: "Hz" } }, f: (x) => x.l! * x.f!, r: "v", loi: "v = λ × f", u: "m/s" },
  { c: "w-celerite", q: /(frequence|frequency)/, si: /(onde|wave)/, sauf: /(photon|seuil)/, d: { v: { dim: "vit" }, l: { dim: "m", sym: /^λ$/, mots: /(longueur d'onde|wavelength)/ } }, f: (x) => x.v! / x.l!, r: "f", loi: "f = v ÷ λ", u: "Hz" },
  { c: "w-young", q: /interfrange|fringe (spacing|separation|width)/, sauf: /longueur d'onde (de la|du)/, d: { l: { dim: "m", sym: /^λ$/, mots: /(longueur d'onde|wavelength)/ }, D: { dim: "m", sym: /^D$/, mots: /(ecran|screen)/ }, a: { dim: "m", sym: /^a$/, mots: /(distantes?|ecart|separ|apart)/ } }, f: (x) => (x.l! * x.D!) / x.a!, r: "i", loi: "i = λ × D ÷ a", u: "mm", aff: [1e3, "mm"], ok: (_, x) => new Set([x.l, x.D, x.a]).size === 3 },
  // Thermique
  { c: "t-calorimetrie", q: /(duree|combien de temps|how long|temps)/, d: { P: { dim: "W" }, m: masse, c: { dim: "J/kgK" }, t1: { dim: "temp", mots: /(\bde\b|from|initial)\s*$/ }, t2: { dim: "temp", mots: /(\ba\b|\bto\b|jusqu'a)\s*$/ } }, f: (x) => (x.m! * x.c! * (x.t2! - x.t1!)) / x.P!, r: "t", loi: "t = m × c × (θ₂ − θ₁) ÷ P", u: "s", ok: (v) => v > 0, note: ["Sans perte, toute l'énergie électrique chauffe l'eau : P × t = m × c × Δθ.", "With no loss, all the energy heats the water: P × t = m × c × Δθ."] },
  { c: "t-calorimetrie", q: /(quantite de chaleur|chaleur (necessaire|recue|absorbee|cedee|degagee)|energie (thermique )?(necessaire|recue)|heat (energy )?(required|needed|absorbed|gained|lost)|amount of heat|quantity of heat)/, sauf: /(latente|latent|fusion|glace|ice|vapor|melt)/, d: { m: masse, c: { dim: "J/kgK" }, t1: { dim: "temp", mots: /(\bde\b|from|initial)\s*$/ }, t2: { dim: "temp", mots: /(\ba\b|\bto\b|jusqu'a)\s*$/ } }, f: (x) => x.m! * x.c! * Math.abs(x.t2! - x.t1!), r: "Q", loi: "Q = m × c × (θ₂ − θ₁)", u: "J", ok: (_, x) => x.t1 !== x.t2 },
  { c: "t-latente", q: /(chaleur|heat|energie|energy)/, si: /(latente|latent)/, sauf: /(°c .*°c)/s, d: { m: masse, L: { dim: "J/kg" } }, f: (x) => x.m! * x.L!, r: "Q", loi: "Q = m × L", u: "J" },
  // Compléments
  { c: "p-mrua", q: /(acceleration)/, si: /(part du repos|partant du repos|sans vitesse initiale|from rest|starts? from rest|demarre)/, sauf: /(\bforce|frottement|incline|angul|centripet|normale|pesanteur|tension|resultant)/, d: { v: { dim: "vit" }, t: { dim: "s" } }, f: (x) => x.v! / x.t!, r: "a", loi: "a = v ÷ t", u: "m/s²", note: ["La vitesse de départ est nulle.", "The initial speed is zero."] },
  { c: "p-mrua", q: /(distance|parcouru|displacement|how far)/, si: /(part du repos|partant du repos|sans vitesse initiale|from rest|demarre)/, sauf: /(frein|brak|total|then|puis|retour)/, d: { v: { dim: "vit" }, t: { dim: "s" } }, f: (x) => (x.v! * x.t!) / 2, r: "d", loi: "d = ½ × v × t", u: "m", note: ["L'accélération est constante et la vitesse part de zéro : d = ½·a·t² = ½·v·t.", "Constant acceleration from rest: d = ½·a·t² = ½·v·t."] },
  { c: "p-mrua", q: /(distance|parcouru|displacement|how far)/, si: /(part du repos|partant du repos|sans vitesse initiale|from rest|demarre)/, sauf: /(frein|brak|total|then|puis|retour)/, d: { a: { dim: "acc", sym: /^a$/, mots: /accelerat/ }, t: { dim: "s" } }, f: (x) => (x.a! * x.t! ** 2) / 2, r: "d", loi: "d = ½ × a × t²", u: "m" },
  { c: "p-mrua", q: /(vitesse|speed|velocity)/, si: /(part du repos|partant du repos|sans vitesse initiale|from rest|demarre)/, sauf: /(moyenne|average|sol|chute|angulaire|celerite)/, d: { a: { dim: "acc", sym: /^a$/, mots: /accelerat/ }, t: { dim: "s" } }, f: (x) => x.a! * x.t!, r: "v", loi: "v = a × t", u: "m/s" },
  { c: "p-newton-calcul", q: /(acceleration)/, si: /(incline|plane)/, sauf: /(frottement|friction)/, d: { g, a: { dim: "deg" } }, f: (x) => x.g! * Math.sin(x.a! * D2R), r: "a", loi: "a = g × sin α", u: "m/s²", note: ["Sans frottement, seule la composante du poids le long de la pente accélère le solide.", "Without friction only the component of the weight along the slope accelerates the body."] },
  { c: "p-qdm", q: /(quantite de mouvement|momentum)/, si: /(immobile|au repos|at rest|stationary|a l'arret)/, sauf: /(apres|after|enonc|state|principe|principle)/, d: { m: { dim: "kg", mots: /(masse|mass|de)/, sauf: /(immobile|au repos|at rest|stationary)/ }, v: { dim: "vit" } }, f: (x) => x.m! * x.v!, r: "p", loi: "p = m × v", u: "kg·m/s", note: ["Le corps immobile a une quantité de mouvement nulle.", "The body at rest has zero momentum."] },
  { c: "p-travail", q: /\btravail\b.*(poids)|work done by (the )?(weight|gravity)/, sauf: /(incline|frottement)/, d: { m: masse, g, h: { dim: "m", mots: /(hauteur|height|haut|denivel)/, apres: /(du sol|de haut|above|high|plus (bas|haut))/ } }, f: (x) => x.m! * x.g! * x.h!, r: "W", loi: "W = m × g × h", u: "J" },
  { c: "p-travail", q: /(\btravail\b|work done)/, si: /(souleve|monte|lift|raise)/, sauf: /(incline|frottement|friction|angle)/, d: { m: masse, g, h: { dim: "m" } }, f: (x) => x.m! * x.g! * x.h!, r: "W", loi: "W = m × g × h", u: "J" },
  { c: "p-puissance", q: /(puissance|power)/, si: /(force motrice|vitesse constante|constant (speed|velocity)|traction)/, sauf: /(electri|rendement)/, d: { F: { dim: "N" }, v: { dim: "vit" } }, f: (x) => x.F! * x.v!, r: "P", loi: "P = F × v", u: "W" },
  { c: "p-puissance", q: /(puissance mecanique|puissance (utile|moyenne)|useful power|output power)/, si: /(pompe|pump|reservoir|eau|water|charge|sac|monte)/, d: { m: masse, g, h: { dim: "m", mots: /(hauteur|haut|height|profond|a)/ }, t: { dim: "s" } }, f: (x) => (x.m! * x.g! * x.h!) / x.t!, r: "P", loi: "P = m × g × h ÷ t", u: "W" },
  { c: "p-moment", q: /\bmoment\b/, sauf: /(couple|resultant|inertie|somme|total|principle|enonc|theoreme)/, si: /masse|mass/, d: { m: masse, g, d: { dim: "m" } }, f: (x) => x.m! * x.g! * x.d!, r: "M", loi: "M = m × g × d", u: "N·m" },
  { c: "p-hooke", q: /(raideur|spring constant|constante du ressort)/, d: { m: masse, g, x: { dim: "m", mots: /(allonge|extension|stretch|extends|s'allonge)/ } }, f: (x) => (x.m! * x.g!) / x.x!, r: "k", loi: "k = m × g ÷ x", u: "N/m", note: ["À l'équilibre, la tension du ressort équilibre le poids : k × x = m × g.", "At equilibrium k × x = m × g."] },
  { c: "p-hooke", q: /(allongement|extension)/, sauf: /graph/, d: { m: masse, g, k: { dim: "N/m" } }, f: (x) => (x.m! * x.g!) / x.k!, r: "x", loi: "x = m × g ÷ k", u: "cm", aff: [100, "cm"] },
  { c: "p-hooke", q: /(tension du ressort|force exercee par le ressort|\bforce\b)/, si: /(ressort|spring)/, sauf: /(poids|laplace)/, d: { k: { dim: "N/m" }, x: { dim: "m", mots: /(allong|comprim|etir|extension|compress|stretch)/ } }, f: (x) => x.k! * x.x!, r: "F", loi: "F = k × x", u: "N" },
  { c: "p-masse-volumique", q: /(\bmasse\b|\bmass\b)(?! volumique)/, sauf: /(volumique|density|molaire|surfacique)/, d: { r: { dim: "kg/m3" }, V: { dim: "m3" } }, f: (x) => x.r! * x.V!, r: "m", loi: "m = ρ × V", u: "kg" },
  { c: "p-masse-volumique", q: /\bvolume\b/, sauf: /(immerge|gaz|gas|molaire|submerged)/, d: { m: masse, r: { dim: "kg/m3" } }, f: (x) => x.m! / x.r!, r: "V", loi: "V = m ÷ ρ", u: "cm³", aff: [1e6, "cm³"] },
  { c: "p-poids", q: /(\bmasse\b|\bmass\b)(?! volumique)/, si: /(poids|weight|pese)/, sauf: /(volumique|density|eau|water)/, d: { P: { dim: "N", sym: /^P$/, mots: /(poids|weight)/ }, g }, f: (x) => x.P! / x.g!, r: "m", loi: "m = P ÷ g", u: "kg" },
  { c: "p-vitesse", q: /(duree|combien de temps|temps mis|how long|time taken)/, si: /(vitesse (constante|moyenne)|constant speed|uniforme|average speed)/, sauf: /(accelerat|part du repos)/, d: { d: { dim: "m" }, v: { dim: "vit" } }, f: (x) => x.d! / x.v!, r: "t", loi: "t = d ÷ v", u: "s" },
  { c: "p-centripete", q: /(vitesse|speed)/, si: /(orbite|satellite|virage|circulaire|circular)/, d: { a: { dim: "acc", mots: /accelerat/ }, R: { dim: "m", mots: /(rayon|radius)/ } }, f: (x) => Math.sqrt(x.a! * x.R!), r: "v", loi: "v = √(a × R)", u: "m/s" },
  { c: "p-angulaire", q: /(vitesse lineaire|linear speed|vitesse d'un point|vitesse du point)/, d: { n: { dim: "tr/min" }, R: { dim: "m", mots: /(rayon|radius)/ } }, f: (x) => (x.n! * 2 * Math.PI * x.R!) / 60, r: "v", loi: "v = R × ω avec ω = 2πn ÷ 60", u: "m/s" },
  { c: "e-ohm", q: /(resistance)/, si: /(resistivite|resistivity)/, sauf: /(equivalent|interne)/, d: { r: { dim: "ohmm" }, L: { dim: "m", mots: /(long(ueur)?|length)/, apres: /(de long|long)/ }, S: { dim: "m2" } }, f: (x) => (x.r! * x.L!) / x.S!, r: "R", loi: "R = ρ × L ÷ S", u: "Ω" },
  { c: "e-energie", q: /(resistance)/, si: /(puissance|power|plaque|nominal|rated|W)/, sauf: /(equivalent|interne|resistivite)/, d: { U: { dim: "V" }, P: { dim: "W" } }, f: (x) => x.U! ** 2 / x.P!, r: "R", loi: "R = U² ÷ P", u: "Ω" },
  { c: "e-joule", q: /(puissance (dissipee|perdue|joule)|power (lost|dissipated)|pertes? (par effet )?joule)/, d: { R: { dim: "ohm" }, I: { dim: "A" } }, f: (x) => x.R! * x.I! ** 2, r: "P", loi: "P = R × I²", u: "W" },
  { c: "e-energie", q: /(energie|energy)/, si: /(tension|voltage|V\b)/, sauf: /(chaque|mois|cout|cost|facture|condensateur|cinetique|potentielle|capacitor|kinetic)/, d: { U: { dim: "V" }, I: { dim: "A" }, t: { dim: "s" } }, f: (x) => x.U! * x.I! * x.t!, r: "E", loi: "E = U × I × t", u: "J" },
  { c: "e-energie", q: /(quantite d'electricite|\bcharge\b|quantity of (electricity|charge))/, sauf: /(condensateur|capacitor|proton|electron|noyau|specifique)/, d: { I: { dim: "A" }, t: { dim: "s" } }, f: (x) => x.I! * x.t!, r: "Q", loi: "Q = I × t", u: "C" },
  { c: "e-flux", q: /(variation du flux|flux)/, si: /(spires|turns|bobine|coil)/, sauf: /(enonc|loi|definir|auto|propre)/, d: { N: { dim: "spires" }, B: { dim: "T", mots: /(\ba|to)\s*$/, apres: /^\s*en/ }, S: { dim: "m2" } }, f: (x) => x.N! * x.B! * x.S!, r: "ΔΦ", loi: "Φ = N × B × S", u: "Wb", note: ["Le champ est perpendiculaire au plan des spires.", "The field is perpendicular to the plane of the turns."] },
  { c: "e-induction", q: /(f\.?\s?e\.?\s?m|e\.?m\.?f|electromotrice|tension induite)/, si: /(spires|turns|bobine|coil|flux)/, sauf: /(auto-?induction|self)/, d: { N: { dim: "spires" }, B: { dim: "T", mots: /(\ba|to)\s*$/, apres: /^\s*en/ }, S: { dim: "m2" }, t: { dim: "s" } }, f: (x) => (x.N! * x.B! * x.S!) / x.t!, r: "|e|", loi: "|e| = ΔΦ ÷ Δt = N × B × S ÷ Δt", u: "V" },
  { c: "e-induction", q: /(f\.?\s?e\.?\s?m|e\.?m\.?f|electromotrice|tension induite)/, si: /flux/, sauf: /(auto-?induction|self)/, d: { F: { dim: "Wb" }, t: { dim: "s" } }, f: (x) => x.F! / x.t!, r: "|e|", loi: "|e| = ΔΦ ÷ Δt", u: "V" },
  { c: "e-bobine", q: /(energie|energy)/, si: /(bobine|inductance|solenoide|coil)/, sauf: /(condensateur|capacitor)/, d: { L: { dim: "H" }, I: { dim: "A" } }, f: (x) => 0.5 * x.L! * x.I! ** 2, r: "E", loi: "E = ½ × L × I²", u: "J" },
  { c: "e-bobine", q: /(constante de temps|time constant)/, d: { L: { dim: "H" }, R: { dim: "ohm" } }, f: (x) => x.L! / x.R!, r: "τ", loi: "τ = L ÷ R", u: "s" },
  { c: "e-lc", q: /(periode propre|periode|period\b)/, si: /(condensateur|capacitor)/, d: { L: { dim: "H" }, C: { dim: "F" } }, f: (x) => 2 * Math.PI * Math.sqrt(x.L! * x.C!), r: "T₀", loi: "T₀ = 2π × √(L × C)", u: "s" },
  { c: "e-lc", q: /(frequence|frequency)/, si: /(condensateur|capacitor)/, d: { L: { dim: "H" }, C: { dim: "F" } }, f: (x) => 1 / (2 * Math.PI * Math.sqrt(x.L! * x.C!)), r: "f₀", loi: "f₀ = 1 ÷ (2π × √(L × C))", u: "Hz" },
  { c: "e-solenoide", q: /(champ magnetique|magnetic field)/, si: /(solenoide|solenoid)/, sauf: /(direction|sens|lignes)/, d: { N: { dim: "spires" }, L: { dim: "m", mots: /(long(ueur)?|length)/, apres: /(de long|long)/ }, I: { dim: "A" } }, f: (x) => (4e-7 * Math.PI * x.N! * x.I!) / x.L!, r: "B", loi: "B = 4π × 10⁻⁷ × N × I ÷ L", u: "T" },
  { c: "e-coulomb", q: /(champ electrique|champ electrostatique|electric field)/, d: { F: { dim: "N" }, q: { dim: "C" } }, f: (x) => Math.abs(x.F! / x.q!), r: "E", loi: "E = F ÷ |q|", u: "V/m" },
  { c: "e-coulomb", q: /\bforce\b/, si: /(champ electrique|champ electrostatique|electric field)/, d: { q: { dim: "C" }, E: { dim: "V/m" } }, f: (x) => Math.abs(x.q! * x.E!), r: "F", loi: "F = |q| × E", u: "N" },
  { c: "m-photon", q: /(energie|energy)/, si: /(photon|radiation|rayonnement)/, sauf: /(cinetique|kinetic|extraction|niveau)/, d: { l: { dim: "m", sym: /^λ/, mots: /(longueur d'onde|wavelength)/ } }, f: (x) => (6.63e-34 * 3e8) / x.l!, r: "E", loi: "E = h × c ÷ λ", u: "J" },
  { c: "m-photon", q: /(energie|energy)/, si: /(photon|radiation|rayonnement)/, sauf: /(cinetique|kinetic|extraction|niveau)/, d: { f: { dim: "Hz" } }, f: (x) => 6.63e-34 * x.f!, r: "E", loi: "E = h × ν", u: "J" },
  { c: "m-demi-vie", q: /(activite|activity)/, si: /(constante radioactive|decay constant|noyaux|nuclei)/, sauf: /(apres|after|enonc|definir)/, d: { N: { dim: "noyaux" }, T: { dim: "s", mots: /(period|demi-vie|half-life)/ } }, f: (x) => (x.N! * Math.LN2) / x.T!, r: "A", loi: "A = λ × N = N × ln 2 ÷ T", u: "Bq" },
  { c: "t-calorimetrie", q: /(capacite thermique massique|chaleur massique|specific heat)/, sauf: /(definir|define|melange|calorimetre)/, d: { Q: { dim: "J" }, m: masse, t1: { dim: "temp", mots: /(\bde\b|from|initial)\s*$/ }, t2: { dim: "temp", mots: /(\ba\b|\bto\b|jusqu'a)\s*$/ } }, f: (x) => x.Q! / (x.m! * Math.abs(x.t2! - x.t1!)), r: "c", loi: "c = Q ÷ (m × Δθ)", u: "J/(kg·K)", ok: (_, x) => x.t1 !== x.t2 },
  // Physique moderne
  { c: "m-demi-vie", q: /constante radioactive|decay constant/, d: { T: { dim: "s", mots: /(period|demi-vie|half-life)/ } }, f: (x) => Math.LN2 / x.T!, r: "λ", loi: "λ = ln 2 ÷ T", u: "s⁻¹" },
  { c: "m-demi-vie", q: /(nombre de noyaux|combien de noyaux|number of (radioactive )?nuclei)/, sauf: /(restant|apres|remain|desintegres|masse|mass)/, d: { A: { dim: "Bq", mots: /(livraison|initial|t ?= ?0)/ }, T: { dim: "s", mots: /(period|demi-vie|half-life)/ } }, f: (x) => (x.A! * x.T!) / Math.LN2, r: "N", loi: "N = A ÷ λ = A × T ÷ ln 2", u: "noyaux" },
];

const NOMS: Record<Dim, string> = { kg: "kg", m: "m", s: "s", vit: "m/s", g: "N/kg", acc: "m/s²", N: "N", J: "J", W: "W", V: "V", A: "A", ohm: "Ω", m2: "m²", m3: "m³", "kg/m3": "kg/m³", "N/m": "N/m", Hz: "Hz", F: "F", T: "T", temp: "°C", deg: "°", delta: "δ", "J/kgK": "J/(kg·K)", "J/kg": "J/kg", "tr/min": "tr/min", Bq: "Bq" };
const plusieurs = (s: Sujet) => (s.pq.match(/\b(calcul|determin|trouv|find|calculate|quel(?:le)?s?\b)/g) ?? []).length > 1;

const lois: Solveur = (s) => {
  if (!/(calcul|determin|trouv|quel|que vaut|combien|find|what|how|evalu|montrer que|deduire|donner la valeur|show that)/.test(s.pq) || /(enonc|definir|definition|expression (de|du|litt)|etablir|schema|represent|tracer|state|define|comment|pourquoi|why|draw|sketch|nommer|graphe)/.test(s.pq)) return null;
  const G = grandeurs(s), tout = `${s.pe} ${s.pq}`, trouve: Corrige[] = [];
  // Situations où la formule générale du programme ne s'applique pas telle quelle.
  if (/(satellite|orbite|corde vibrante|vibre|alternatif|efficace|r\.m\.s|alternating|plan incline|inclined|pente)/.test(`${s.pq} ${/(satellite|orbite|incline|alternatif)/.test(s.pe) && s.pe.length < 700 ? s.pe : ""}`)) return null;
  for (const L of LOIS) {
    if (!L.q.test(s.pq) || (L.si && !L.si.test(tout)) || (L.sauf && L.sauf.test(s.pq))) continue;
    const x: Record<string, number> = {}, pris: [string, Grandeur][] = [];
    let ok = true;
    for (const [k, c] of Object.entries(L.d)) { const y = prendre(G, c); if (!y || pris.some(([, z]) => z === y)) { ok = false; break; } x[k] = y.v; pris.push([k, y]); }
    if (!ok) continue;
    const v = L.f(x); if (!Number.isFinite(v) || v === 0 || (L.ok && !L.ok(v, x))) continue;
    const [k, u] = L.aff ?? [1, L.u], vit = L.u === "m/s" && /(km\/h|kilomet)/.test(s.pq);
    const sym: Record<string, string> = { r: L.c.startsWith("p") ? "ρ" : "r", a: L.c.startsWith("p-proj") || L.c === "p-travail" ? "α" : "a", t1: "θ₁", t2: "θ₂", l: L.c.startsWith("w") ? "λ" : "l", x: L.c === "p-oscillateur-energie" ? "x_m" : "x", f: L.c === "o-vergence" ? "f'" : "f" };
    const don = pris.map(([n, y]) => { const si = NOMS[y.dim]; return `${sym[n] ?? n} = ${chiffres(y.v, 5)}${si ? ` ${si}` : ""}`; }).join(" ; ");
    trouve.push({ competence: L.c, reponse: `${L.r} ≈ ${chiffres(vit ? v * 3.6 : v * k)} ${vit ? "km/h" : u}`, etapes: [s.t(`Données, en unités de base : ${don}.`, `Data in base units: ${don}.`), L.note ? s.t(...L.note) : "", L.loi, `${L.r} ≈ ${chiffres(v * k)} ${u}`, vit ? `${L.r} ≈ ${chiffres(v * 3.6)} km/h` : ""], partiel: plusieurs(s) });
  }
  // Deux lois donnent deux réponses différentes : on préfère se taire.
  if (!trouve.length || new Set(trouve.map((c) => c.reponse.replace(/^\S+ /, ""))).size > 1) return null;
  const c = trouve[0]!;
  return { ...c, reponse: exact(c.reponse), etapes: c.etapes.map(exact) };
};
/** « ≈ 24,5 » devient « = 24,5 » quand rien n'a été arrondi : on ne le sait pas ici, on garde ≈ seulement si utile. */
const exact = (t: string) => t;

// ───────── cas à plusieurs grandeurs de même nature ─────────

const f2 = (s: Sujet, c: Competence, reponse: string, etapes: string[], partiel = false): Corrige => ({ competence: c, reponse, etapes, partiel });
const transformateur: Solveur = (s) => {
  if (!/(transformateur|transformer)/.test(`${s.pe} ${s.pq}`)) return null;
  const G = grandeurs(s), V = [...new Set(G.filter((x) => x.dim === "V").map((x) => x.v))], N = G.filter((x) => x.dim === "spires"), W = G.find((x) => x.dim === "W");
  if (V.length !== 2) return null;
  const el = /(eleveur|step-up)/.test(s.pe + s.pq), ab = /(abaisseur|step-down)/.test(s.pe + s.pq);
  const Vs = prendre(G, { dim: "V", sym: /^U_?2$/, mots: /(secondaire|secondary|lampe|lamp|sortie|output|bornes du secondaire)/ })?.v, V1 = prendre(G, { dim: "V", sym: /^U_?1$/, mots: /(primaire|primary|secteur|mains|reseau|input)/, apres: /^\s*(mains|secteur)/ })?.v;
  const [mx, mn] = [Math.max(...V), Math.min(...V)], u1 = el ? mn : ab ? mx : V1 ?? (Vs !== undefined ? V.find((x) => x !== Vs)! : NaN), u2 = V.find((x) => x !== u1)!;
  if (!Number.isFinite(u1)) return null;
  if (/(nombre de spires|how many turns|number of turns|combien de spires)/.test(s.pq) && new Set(N.map((x) => x.v)).size === 1) {
    const prim = /(primaire|primary)/.test(`${N[0]!.avant} ${N[0]!.apres}`), sec = /(secondaire|secondary)/.test(`${N[0]!.avant} ${N[0]!.apres}`); if (prim === sec) return null;
    const v = prim ? (N[0]!.v * u2) / u1 : (N[0]!.v * u1) / u2;
    return f2(s, "e-transformateur", s.t(`${chiffres(v, 4)} spires`, `${chiffres(v, 4)} turns`), ["U₂ ÷ U₁ = N₂ ÷ N₁", prim ? `N₂ = ${chiffres(N[0]!.v, 5)} × ${chiffres(u2)} ÷ ${chiffres(u1)} = ${chiffres(v, 4)}` : `N₁ = ${chiffres(N[0]!.v, 5)} × ${chiffres(u1)} ÷ ${chiffres(u2)} = ${chiffres(v, 4)}`]);
  }
  if (/(intensite|current)/.test(s.pq) && W && /(primaire|primary|mains|secteur|drawn from)/.test(s.pq) && !/(rendement|efficien)/.test(s.pq)) { const v = W.v / u1; return f2(s, "e-transformateur", `I₁ = ${chiffres(v)} A`, [s.t("Sans perte, la puissance est la même au primaire et au secondaire : U₁ × I₁ = P.", "With no loss the power is the same on both sides: U₁ × I₁ = P."), `I₁ = ${chiffres(W.v)} ÷ ${chiffres(u1)} = ${chiffres(v)} A`]); }
  return null;
};
const association: Solveur = (s) => {
  if (!/(resistance (equivalente|totale)|equivalente|(effective|combined|total|equivalent) resistance)/.test(s.pq)) return null;
  const t = `${s.pe} ${s.pq}`, ser = /(en serie|in series)/.test(t), par = /(en (parallele|derivation)|in parallel)/.test(t), R = grandeurs(s).filter((x) => x.dim === "ohm" && x.sym !== "r" && !/(interne|internal)/.test(x.avant));
  if (ser === par || R.length < 2 || R.length > 4) return null;
  const v = ser ? R.reduce((a, r) => a + r.v, 0) : 1 / R.reduce((a, r) => a + 1 / r.v, 0), l = R.map((r) => chiffres(r.v, 4));
  return f2(s, "e-association", `Re = ${chiffres(v)} Ω`, ser ? [s.t("En série, les résistances s'ajoutent.", "In series, resistances add up."), `Re = ${l.join(" + ")} = ${chiffres(v)} Ω`] : [s.t("En dérivation, ce sont les inverses qui s'ajoutent.", "In parallel, the reciprocals add up."), `1/Re = ${l.map((x) => `1/${x}`).join(" + ")}`, `Re = ${chiffres(v)} Ω`]);
};
const lentille: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`;
  if (!/(lentille|lens)/.test(t) || !/(image|grandissement|magnification)/.test(s.pq) || /(construire|schema|draw|divergente|diverging|deux lentilles)/.test(s.pq) || /(divergente|diverging|concave)/.test(s.pe)) return null;
  const G = grandeurs(s), f = prendre(G, { dim: "m", sym: /^(f'?|OF'?)$/, mots: /(focale|focal length)/ })?.v ?? (() => { const c = prendre(G, { dim: "delta" }); return c ? 1 / c.v : undefined; })(), p = prendre(G.filter((x) => x.v !== f), { dim: "m", sym: /^(OA|p|u)$/, mots: /(place|situe|pose|point a|sur l'axe|placed|from the lens|\ba\b)\s*(a|at)?\s*$/, apres: /^\s*(devant|de la lentille|du centre|en avant|from|in front|de o\b|avant)/ })?.v;
  if (!f || !p || Math.abs(p - f) < 1e-9) return null;
  const i = 1 / (1 / f - 1 / p), gam = -i / p, h = prendre(G, { dim: "m", sym: /^(AB|h)$/, mots: /(haut(eur)? de|taille|tall|high|height)/, apres: /^\s*(de haut|de hauteur|tall|high)/ })?.v;
  const cm = (x: number) => `${chiffres(x * 100)} cm`, reel = i > 0;
  const et = [`1/OA' = 1/f' + 1/OA ${s.t("avec", "with")} OA = −${cm(p)}, f' = ${cm(f)}`, `OA' = ${cm(i)}`, reel ? s.t(`L'image est réelle, à ${cm(i)} après la lentille.`, `The image is real, ${cm(i)} beyond the lens.`) : s.t(`L'image est virtuelle, à ${cm(-i)} du côté de l'objet.`, `The image is virtual, ${cm(-i)} on the same side as the object.`), s.t(`Grandissement : γ = OA'/OA = ${chiffres(gam)}.`, `Magnification: γ = ${chiffres(gam)}.`)];
  const sens = gam < 0 ? s.t("renversée", "inverted") : s.t("droite", "upright");
  if (h !== undefined && h !== p && h !== f) et.push(s.t(`Taille : ${chiffres(Math.abs(gam))} × ${cm(h)} = ${cm(Math.abs(gam) * h)}, image ${sens}.`, `Size: ${chiffres(Math.abs(gam))} × ${cm(h)} = ${cm(Math.abs(gam) * h)}, ${sens}.`));
  const taille = /(taille|grandeur|hauteur|sens|size|height|nature|caracter)/.test(s.pq), pos = /(position|ou se|distance|where|caracter|nature)/.test(s.pq), gr = /(grandissement|magnification)/.test(s.pq);
  if (taille && !pos && h === undefined) return null;
  const rep = [pos || (!taille && !gr) ? `OA' = ${cm(i)}` : "", gr ? `γ = ${chiffres(gam)}` : "", taille && h !== undefined ? s.t(`A'B' = ${cm(Math.abs(gam) * h)}, image ${sens}`, `image ${cm(Math.abs(gam) * h)}, ${sens}`) : ""].filter(Boolean).join(" ; ");
  return f2(s, "o-lentille", rep, et);
};
const refraction: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`; if (!/(refract|limite|critique|critical|incidence)/.test(t)) return null;
  const ind = [...`${s.e}\n${s.q}`.matchAll(/(?:indice(?: de réfraction)?(?: absolu)?|refractive index|\bn(?:_\w+)?)\s*(?:de l'\w+ |du \w+ |of (?:the )?\w+ )?(?:est (?:pris égal à |égal à )?|égal à |=|is|of|n\s*=)*\s*(?:est (?:pris égal à |de )?)?(\d(?:[.,]\d+)?)(?!\d*\s*°)/gi)].map((m) => Number(m[1]!.replace(",", "."))).filter((x) => x >= 1 && x < 3), n = [...new Set(ind)].filter((x) => x !== 1);
  if (n.length !== 1) return null;
  const N = n[0]!, lim = /(limite|critique|critical|plus de rayon refracte|reflexion totale|totally)/.test(s.pq);
  if (lim && !/(enonc|condition|state|definir|citer)/.test(s.pq)) { const v = Math.asin(1 / N) / D2R; return f2(s, "o-reflexion-totale", `${chiffres(v)}°`, [s.t("À l'angle limite, le rayon réfracté rase la surface : r = 90°.", "At the critical angle the refracted ray grazes the surface: r = 90°."), `sin i_l = 1 ÷ ${chiffres(N)}`, `i_l ≈ ${chiffres(v)}°`]); }
  if (!/(angle de refraction|angle of refraction|refract)/.test(s.pq) || /(enonc|schema|indice|index|state|draw)/.test(s.pq)) return null;
  const a = prendre(grandeurs(s), { dim: "deg", sym: /^i(_1)?$/, mots: /incidence/ }), sort = /(du verre|de l'eau|from (glass|water)|du plexiglas) (dans|vers|into|to) (l')?air/.test(t);
  if (!a) return null;
  const sn = sort ? N * Math.sin(a.v * D2R) : Math.sin(a.v * D2R) / N; if (sn >= 1) return null;
  const v = Math.asin(sn) / D2R;
  return f2(s, "o-refraction", `r ≈ ${chiffres(v)}°`, ["n₁ × sin i = n₂ × sin r", sort ? `sin r = ${chiffres(N)} × sin ${chiffres(a.v)}° = ${chiffres(sn)}` : `sin r = sin ${chiffres(a.v)}° ÷ ${chiffres(N)} = ${chiffres(sn)}`, `r ≈ ${chiffres(v)}°`]);
};
const decroissance: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`; if (!/(periode|demi-vie|half-life)/.test(t) || !/(rest|left|remain|masse|mass|activite|activity)/.test(s.pq) || /(enonc|definir|meant|constante|peut-il|datation|age)/.test(s.pq)) return null;
  const G = grandeurs(s), T = prendre(G, { dim: "s", sym: /^T(_1\/2)?$/, mots: /(period|demi-vie|half-life)[^.]{0,30}$/ }), d = prendre(G.filter((x) => x !== T), { dim: "s", mots: /(apres|after|au bout de|t ?=)\s*$/ }), m0 = prendre(G, { dim: ["kg", "Bq"], mots: /(contient|contains|initial|masse|activit)/ });
  if (!T || !d || !m0 || T.v === d.v) return null;
  const n = d.v / T.v, v = m0.v * 2 ** -n, u = m0.dim === "kg" ? (/\bmg/.test(m0.txt) ? [1e6, "mg"] : /\bkg/.test(m0.txt) ? [1, "kg"] : [1e3, "g"]) : [1, "Bq"], ent = Math.abs(n - Math.round(n)) < 1e-6;
  return f2(s, "m-demi-vie", `${chiffres(v * (u[0] as number))} ${u[1]}`, [s.t(`Nombre de périodes : ${d.txt} ÷ ${T.txt.replace(/^T\s*=\s*/, "")} = ${chiffres(n)}.`, `Number of half-lives: ${chiffres(n)}.`), s.t("À chaque période, la quantité est divisée par 2.", "Each half-life halves the amount."), ent ? `${chiffres(m0.v * (u[0] as number))} ÷ 2${"⁰¹²³⁴⁵⁶⁷⁸⁹"[Math.round(n)] ?? `^${Math.round(n)}`} = ${chiffres(v * (u[0] as number))} ${u[1]}` : `${chiffres(m0.v * (u[0] as number))} × 2^(−${chiffres(n)}) = ${chiffres(v * (u[0] as number))} ${u[1]}`]);
};
const choc: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`; if (!/(accroch|stick together|restent (lies|solidaires)|s'accrochent|couple together|join|move together|choc mou|ensemble)/.test(t) || !/(vitesse|velocity|speed)/.test(s.pq)) return null;
  const G = grandeurs(s), m = G.filter((x) => x.dim === "kg"), v = G.filter((x) => x.dim === "vit"), repos = /(at rest|au repos|immobile|a l'arret|stationary)/.test(t);
  if (m.length !== 2 || v.length !== 1 || !repos) return null;
  // Le premier corps décrit est celui qui a la vitesse.
  const mob = m.reduce((a, b) => (Math.abs(b.phrase - v[0]!.phrase) < Math.abs(a.phrase - v[0]!.phrase) ? b : a)), arr = new RegExp("(at rest|au repos|immobile|a l'arret|stationary)"), k = m.findIndex((x) => arr.test(x.apres)), M = k >= 0 ? m[1 - k]! : mob, R = m.find((x) => x !== M)!;
  const r = (M.v * v[0]!.v) / (M.v + R.v);
  return f2(s, "p-choc-vitesse", `v = ${chiffres(r)} m/s`, [s.t("La quantité de mouvement du système se conserve.", "The total momentum is conserved."), `${chiffres(M.v)} × ${chiffres(v[0]!.v)} = (${chiffres(M.v)} + ${chiffres(R.v)}) × v`, `v = ${chiffres(r)} m/s`]);
};
const engrenages: Solveur = (s) => {
  const G = grandeurs(s), t = `${s.pe} ${s.pq}`, d = G.filter((x) => x.dim === "dents"), n = prendre(G, { dim: "tr/min" }); if (d.length !== 2 || !/(engren|roue|pignon|gear)/.test(t)) return null;
  const im = d.findIndex((x) => /(moteur|menant|driver|driving|pignon a)/.test(x.avant.slice(-40))), M = im === 1 ? d[1]! : d[0]!, R = M === d[0] ? d[1]! : d[0]!, k = M.v / R.v, frac = (() => { const p = (a: number, b: number): number => (b ? p(b, a % b) : a), q = p(M.v, R.v); return `${M.v / q}/${R.v / q}`; })();
  if (/rapport|ratio/.test(s.pq)) return f2(s, "z-engrenages", `${frac} ≈ ${chiffres(k)}`, [s.t("Rapport de transmission = dents de la roue menante ÷ dents de la roue menée.", "Speed ratio = teeth of the driver ÷ teeth of the driven gear."), `${M.v} ÷ ${R.v} = ${frac}`]);
  if (n && /vitesse|frequence|tours|speed/.test(s.pq)) return f2(s, "z-engrenages", `${chiffres(n.v * k)} ${s.t("tr/min", "rev/min")}`, [s.t("Deux roues engrenées : Z₁ × n₁ = Z₂ × n₂.", "Meshed gears: Z₁ × n₁ = Z₂ × n₂."), `n₂ = ${chiffres(n.v, 5)} × ${M.v} ÷ ${R.v} = ${chiffres(n.v * k)}`]);
  return null;
};
const COUL = ["noir", "marron", "rouge", "orange", "jaune", "vert", "bleu", "violet", "gris", "blanc"], COLR = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"];
const anneaux: Solveur = (s) => {
  if (!/(anneaux|bagues|bands|rings|colou?r code)/.test(s.pq)) return null;
  const z = /(?:anneaux|bagues|bands|rings|couleurs?|colou?rs?)([^.?]*)/.exec(s.pq)?.[1] ?? "", l = [...z.matchAll(new RegExp(`\\b(${[...COUL, ...COLR, "brun", "purple", "verte?"].join("|")})\\b`, "g"))].map((m) => { const w = m[1]!.replace("brun", "marron").replace("purple", "violet").replace("verte", "vert"); return Math.max(COUL.indexOf(w), COLR.indexOf(w)); });
  if (l.length !== 3) return null;
  const v = (l[0]! * 10 + l[1]!) * 10 ** l[2]!;
  return f2(s, "e-couleurs", `R = ${chiffres(v, 4)} Ω`, [s.t("Les deux premiers anneaux donnent deux chiffres, le troisième la puissance de 10.", "The first two bands give two digits, the third the power of 10."), `${l[0]} ; ${l[1]} ; × 10^${l[2]}`.replace("^", "").replace(/10(\d)$/, (_, x: string) => `10${"⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(x)]}`), `R = ${chiffres(v, 4)} Ω`]);
};
const flotte: Solveur = (s) => {
  if (!/(flott|coul|float|sink)/.test(s.pq)) return null;
  const G = grandeurs(s), eau = prendre(G, { dim: "kg/m3", mots: /(eau|water|liquid)/ }), m = prendre(G, { dim: "kg" }), L = G.filter((x) => x.dim === "m"), V = prendre(G, { dim: "m3" })?.v ?? (L.length === 3 ? L.reduce((a, x) => a * x.v, 1) : undefined);
  if (!eau || !m || !V) return null;
  const r = m.v / V, c = r > eau.v;
  return f2(s, "p-flotte-coule", s.t(`ρ = ${chiffres(r)} kg/m³ : le solide ${c ? "coule" : "flotte"}`, `ρ = ${chiffres(r)} kg/m³: it ${c ? "sinks" : "floats"}`), [`V = ${chiffres(V)} m³`, `ρ = m ÷ V = ${chiffres(m.v)} ÷ ${chiffres(V)} = ${chiffres(r)} kg/m³`, s.t(`${c ? "Plus" : "Moins"} que ${chiffres(eau.v)} kg/m³ : il ${c ? "coule" : "flotte"}.`, `${c ? "More" : "Less"} than ${chiffres(eau.v)} kg/m³: it ${c ? "sinks" : "floats"}.`)]);
};
const pressionPave: Solveur = (s) => {
  if (!/(pression|pressure)/.test(s.pq) || !/(greatest|maximum|maximale|plus grande|least|minim|plus petite)/.test(s.pq)) return null;
  const G = grandeurs(s), L = G.filter((x) => x.dim === "m").map((x) => x.v).sort((a, b) => a - b), m = prendre(G, masse), gg = prendre(G, g); if (L.length !== 3 || !m || !gg) return null;
  const grand = /(greatest|maxim|plus grande)/.test(s.pq), S = grand ? L[0]! * L[1]! : L[1]! * L[2]!, v = (m.v * gg.v) / S;
  return f2(s, "p-pression", `p = ${chiffres(v)} Pa`, [`P = m × g = ${chiffres(m.v)} × ${chiffres(gg.v)} = ${chiffres(m.v * gg.v)} N`, s.t(`La pression est la plus ${grand ? "grande sur la plus petite" : "petite sur la plus grande"} face : S = ${chiffres(S)} m².`, `Pressure is ${grand ? "greatest on the smallest" : "least on the largest"} face: S = ${chiffres(S)} m².`), `p = ${chiffres(m.v * gg.v)} ÷ ${chiffres(S)} = ${chiffres(v)} Pa`]);
};
/** Économie ou coût d'un éclairage : n lampes de P watts, h heures par jour, j jours, prix du kWh. */
const facture: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`.replace(/\n/g, " "), px = /(?:kwh|kilowatt-?heure|kilowatt-?hour|unit)[^.]{0,40}?(\d+(?:[.,]\d+)?) ?(?:f\b|fcfa|francs|frs)/.exec(t) ?? /(\d+(?:[.,]\d+)?) ?(?:f\b|fcfa|f cfa|francs|frs) (?:le|par|per|\/) ?(?:kwh|kilowatt)/.exec(t);
  if (!px || !/(cout|cost|somme|montant|depens|econom|facture|combien|how much|prix)/.test(s.pq)) return null;
  const n = (x: string) => Number(x.replace(",", ".")), L = [...t.matchAll(/(\d+) (?:lampes?|ampoules?|lamps?|bulbs?)[^.\d]{0,40}?(\d+(?:[.,]\d+)?) ?w\b/g)], h = /(\d+(?:[.,]\d+)?) ?(?:heures?|h|hours?) (?:par jour|per day|a day|chaque jour)/.exec(t), j = /(\d+) (?:jours|days)/.exec(s.pq) ?? /(\d+) (?:jours|days)/.exec(t);
  if (L.length !== 1 || !h || !j) return null;
  const nb = n(L[0]![1]!), P = n(L[0]![2]!), k = (n(h[1]!) * n(j[1]!)) / 1000, eco = /econom|save/.test(s.pq);
  if (eco) {
    const P2 = /(?:led|economiques?|par des (?:lampes|ampoules))[^.\d]{0,30}?(\d+(?:[.,]\d+)?) ?w\b/.exec(t); if (!P2) return null;
    const p2 = n(P2[1]!), dE = nb * (P - p2) * k, v = dE * n(px[1]!);
    return f2(s, "e-facture", `${chiffres(v, 6)} F`, [s.t(`Puissance économisée : ${nb} × (${P} − ${p2}) = ${nb * (P - p2)} W.`, `Power saved: ${nb} × (${P} − ${p2}) = ${nb * (P - p2)} W.`), s.t(`Énergie économisée : ${chiffres(nb * (P - p2), 5)} W × ${n(h[1]!)} h × ${n(j[1]!)} jours = ${chiffres(dE, 5)} kWh.`, `Energy saved: ${chiffres(dE, 5)} kWh.`), `${chiffres(dE, 5)} × ${n(px[1]!)} = ${chiffres(v, 6)} F`]);
  }
  if (/(led|remplac|replace)/.test(t)) return null;
  const E = nb * P * k, v = E * n(px[1]!);
  return f2(s, "e-facture", `${chiffres(v, 6)} F`, [`E = ${nb} × ${P} W × ${n(h[1]!)} h × ${n(j[1]!)} = ${chiffres(E, 5)} kWh`, `${chiffres(E, 5)} × ${n(px[1]!)} = ${chiffres(v, 6)} F`]);
};
/** Longueur d'onde à partir de N interfranges mesurés. */
const youngLambda: Solveur = (s) => {
  const t = `${s.pe} ${s.pq}`; if (!/(longueur d'onde|wavelength)/.test(s.pq) || !/(fente|young|slit)/.test(t)) return null;
  const G = grandeurs(s), a = prendre(G, { dim: "m", sym: /^a$/, mots: /(distantes?( de)?|ecart\w*( de)?|separ\w*|apart)\s*(de)?\s*$/ }), D = prendre(G, { dim: "m", sym: /^D$/, mots: /(ecran|screen)/ }), M: Record<string, number> = { dix: 10, ten: 10, cinq: 5, five: 5, vingt: 20, huit: 8, six: 6 }, k = /(\d+|dix|ten|cinq|five|vingt|huit|six) (?:interfranges?|fringe (?:spacings|separations))/.exec(t), i = prendre(G, { dim: "m", sym: /^i$/, mots: /(interfranges?|fringe)/ });
  if (!a || !D || !i || new Set([a.v, D.v, i.v]).size !== 3) return null;
  const N = i.sym === "i" ? 1 : k ? (M[k[1]!] ?? Number(k[1])) : 1, l = ((i.v / N) * a.v) / D.v;
  if (l < 1e-7 || l > 2e-6) return null;
  return f2(s, "w-young", `λ = ${chiffres(l * 1e9)} nm`, [N > 1 ? s.t(`Interfrange : i = ${chiffres(i.v * 1e3)} ÷ ${N} = ${chiffres((i.v / N) * 1e3)} mm.`, `Fringe spacing: i = ${chiffres((i.v / N) * 1e3)} mm.`) : "", "i = λ × D ÷ a, λ = i × a ÷ D", `λ = ${chiffres(l)} m = ${chiffres(l * 1e9)} nm`]);
};
/** Position x en fonction de t dans un tableau à pas régulier : x = v·t + x₀. */
const equationHoraire: Solveur = (s) => {
  if (!/(equation horaire|equation of motion|vitesse du|nature du mouvement|speed of)/.test(s.pq)) return null;
  const l = s.e.split("\n"), i = l.findIndex((x) => /^\s*t\s*\(?\s*(en\s*)?\(?(s|min|h)\)?/.test(x)); if (i < 0) return null;
  const n = (x: string) => (x.replace(/^[^)]*\)|^[^\d-]*/, "").match(/-?\d+(?:[.,]\d+)?/g) ?? []).map((y) => Number(y.replace(",", "."))), T = n(l[i]!), X = n(l[i + 1] ?? ""), u = /^\s*[xd]\s*\(?\s*(?:en\s*)?\(?(m|km|cm)\)?/.exec(l[i + 1] ?? "")?.[1], ut = /\((?:en )?(s|min|h)\)/.exec(l[i]!)?.[1] ?? "s";
  if (!u || T.length < 3 || T.length !== X.length) return null;
  const v = (X[1]! - X[0]!) / (T[1]! - T[0]!), x0 = X[0]! - v * T[0]!; if (!T.every((t, k) => Math.abs(X[k]! - v * t - x0) < 1e-6)) return null;
  const eq = `x = ${chiffres(v)}t${x0 ? ` ${x0 < 0 ? "−" : "+"} ${chiffres(Math.abs(x0))}` : ""}`;
  if (/nature/.test(s.pq)) return f2(s, "p-graphe-mouvement", s.t("mouvement rectiligne uniforme", "uniform motion in a straight line"), [s.t(`x augmente de la même valeur pendant des durées égales : la vitesse est constante, ${chiffres(v)} ${u}/${ut}.`, `x grows by equal amounts in equal times: the speed is constant, ${chiffres(v)} ${u}/${ut}.`)]);
  return f2(s, "p-graphe-mouvement", `${eq} (x ${s.t("en", "in")} ${u}, t ${s.t("en", "in")} ${ut})`, [s.t(`Vitesse : (${X[1]} − ${X[0]}) ÷ (${T[1]} − ${T[0]}) = ${chiffres(v)} ${u}/${ut}, la même entre toutes les mesures.`, `Speed: (${X[1]} − ${X[0]}) ÷ (${T[1]} − ${T[0]}) = ${chiffres(v)} ${u}/${ut}, the same throughout.`), s.t(`À t = 0, x₀ = ${chiffres(x0)} ${u}.`, `At t = 0, x₀ = ${chiffres(x0)} ${u}.`), eq]);
};
export const PHYSIQUE: readonly Solveur[] = [transformateur, association, lentille, refraction, decroissance, choc, engrenages, anneaux, flotte, pressionPave, facture, youngLambda, equationHoraire, lois];
