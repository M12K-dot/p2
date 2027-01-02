/** Bureau des Ombres, les neuf autres affaires. Les listes numérotées suivent l'ordre des moteurs : ne pas les réordonner. */
const s = (n: number, one = "", many = "s") => (n > 1 ? many : one);
const pl = (n: number, one = "", many = "s") => (n === 1 ? one : many);
type L = readonly string[];
type Mode = { short: string; brief: string; steps: string[]; win: string; lose: string };
/** Ce qu'une ligne de rapport cite : la personne, le lieu, l'objet volé (par leur numéro). */
export type Cite = { who: number; place: number; loot: number };
/** Un lien du Cas impossible, déjà traduit en identifiants : [question, identifiant]. Question 0 : la personne, 1 : le lieu, 2 : l'heure, 3 : l'objet. */
export type Said = { k: "avec" | "sans" | "ou" | "avant"; x: readonly [number, number]; y: readonly [number, number]; z?: readonly [number, number] };

const NAMES: L = ["Ilse Corbin", "Basile Tamo", "Oriane Feuz", "Kofi Merlan", "Nadège Roux", "Tibor Ancel", "Fanta Dorval", "Lucien Mbia", "Perle Odou", "Samba Valtier", "Edwige Kana", "Hugo Selk"];
const vowel = (x: string) => /^[AEIOUYÉÈH]/i.test(x) && !/^Hugo/.test(x);
const de = (who: number) => (vowel(NAMES[who]!) ? `d'${NAMES[who]}` : `de ${NAMES[who]}`), que = (who: number) => (vowel(NAMES[who]!) ? `qu'${NAMES[who]}` : `que ${NAMES[who]}`);
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

// ───── français ─────
const fr = {
  loot: ["le masque du théâtre", "la cloche du phare", "la boussole du capitaine", "le carnet du gardien", "le tableau de la gare", "la couronne de la fête"], place: ["la gare", "le port", "le marché", "le théâtre", "le phare", "la bibliothèque"], du: ["de la gare", "du port", "du marché", "du théâtre", "du phare", "de la bibliothèque"], au: ["à la gare", "au port", "au marché", "au théâtre", "au phare", "à la bibliothèque"], thing: ["la clé", "la montre", "la lanterne", "la lettre", "l'éventail", "le violon"],
};
const hourFr = (i: number) => `${18 + i} h`;
/** Six étapes, six lignes chacune. Même ordre que FLAWS dans le moteur. */
const linesFr: readonly (readonly ((c: Cite) => string)[])[] = [
  [
    (c) => `À 20 h, ${fr.loot[c.loot]} était à sa place : le registre du gardien le note. À 21 h, la vitrine était vide.`,
    (c) => `Le vent s'est levé à 20 h et ${fr.loot[c.loot]} a disparu juste après. C'est donc le vent qui a ouvert la porte.`,
    (c) => `La serrure n'est pas forcée. La personne qui a pris ${fr.loot[c.loot]} avait donc une clé, ou la porte était ouverte.`,
    () => "Sur deux personnes interrogées, une a entendu un bruit. La moitié de la ville a donc entendu le vol.",
    () => "Personne n'a vérifié, mais tout le quartier répète que le vol a eu lieu à minuit. Retenons minuit.",
    () => "Le musée ferme à 19 h. Après cette heure, seules les personnes inscrites au registre étaient à l'intérieur.",
  ],
  [
    (c) => `Pour voler ${fr.loot[c.loot]}, il fallait passer par ${fr.place[c.place]}. Le nom ${de(c.who)} est sur la liste des visites, donc le vol est signé.`,
    (c) => `Un billet daté du soir, au nom ${de(c.who)}, prouve un passage par ${fr.place[c.place]}. Cela ne prouve pas encore le vol.`,
    (c) => `Un soir de mai, ${NAMES[c.who]} traînait près ${fr.du[c.place]}. ${NAMES[c.who]} y traîne donc tous les soirs.`,
    (c) => `Trois personnes, interrogées séparément, ont vu ${NAMES[c.who]} près ${fr.du[c.place]} vers 20 h 30.`,
    (c) => `${NAMES[c.who]} dit avoir attendu un tram. L'horaire confirme un tram à 20 h 40 : ce point se tient.`,
    (c) => `On raconte ${que(c.who)} connaît un passage secret sous ${fr.place[c.place]}. Notons ce passage comme certain.`,
  ],
  [
    () => "Le témoin a vu une silhouette de dos. Il ne peut pas dire qui c'était, et nous l'écrivons ainsi.",
    (c) => `Un voisin tient d'un cousin ${que(c.who)} a tout avoué. C'est un aveu.`,
    (c) => `Neuf personnes sur dix trouvent ${que(c.who)} a l'air coupable. Il y a donc neuf chances sur dix que ce soit vrai.`,
    () => "Deux témoins donnent la même heure sans s'être parlé. Cette heure devient solide.",
    () => "Ce témoin s'est trompé d'heure une fois. Les témoins se trompent donc toujours.",
    () => "Le témoin porte des lunettes et ne les avait pas ce soir-là. Son récit compte, avec prudence.",
  ],
  [
    (c) => `L'empreinte mesure 26 centimètres, et ${NAMES[c.who]} a cette pointure, comme beaucoup d'autres. La trace n'écarte personne de cette taille, sans plus.`,
    (c) => `Quand ${NAMES[c.who]} marche, ses bottes laissent de la boue. Il y a de la boue ici, donc ce sont ses bottes.`,
    () => "De la peinture fraîche marque la vitrine. Le peintre confirme l'avoir posée à 19 h : la main est passée après.",
    (c) => `${NAMES[c.who]} a éternué, puis l'alarme est tombée en panne. L'éternuement a donc cassé l'alarme.`,
    (c) => `Le fil trouvé est rouge. Le manteau ${de(c.who)} est gris : ce fil vient d'ailleurs.`,
    () => "Le nombre de vols a doublé, de un à deux. La ville est donc deux fois plus dangereuse pour tout le monde.",
  ],
  [
    (c) => `Une personne du club ${de(c.who)} a déjà triché. Tout le club triche donc.`,
    (c) => `${NAMES[c.who]} cherchait de l'argent, comme plusieurs suspects. C'est une raison possible, pas une preuve.`,
    (c) => `Le carnet ${de(c.who)} contient un plan ${fr.du[c.place]}, pour une visite guidée. Il faut vérifier auprès du guide.`,
    (c) => `Toutes les personnes pressées courent. ${NAMES[c.who]} courait, donc c'était pour aller cacher ${fr.loot[c.loot]}.`,
    (c) => `${NAMES[c.who]} avait la clé ${fr.du[c.place]} pour son travail. Quatre autres personnes l'avaient aussi.`,
    (c) => `Depuis l'arrivée ${de(c.who)} en ville, les lampadaires s'éteignent. C'est donc ${NAMES[c.who]} qui les éteint.`,
  ],
  [
    (c) => `Ces pièces se renforcent, mais aucune ne montre ${NAMES[c.who]} avec ${fr.loot[c.loot]}. Il faudra une preuve directe.`,
    (c) => `Nous avons douze pages sur ${NAMES[c.who]} et deux sur les autres. ${NAMES[c.who]} est donc six fois plus coupable.`,
    (c) => `Le journal du soir écrit déjà le nom ${de(c.who)}. Si c'est imprimé, c'est établi.`,
    (c) => `Si ${NAMES[c.who]} avait ${fr.loot[c.loot]} à 20 h 45, on doit y trouver ses empreintes. C'est ce qu'il reste à contrôler.`,
    (c) => `Une personne coupable refuserait de répondre. ${NAMES[c.who]} refuse de répondre, donc ${NAMES[c.who]} est coupable.`,
    () => "Le rapport cite ses sources page par page. Chacun peut donc les relire.",
  ],
];
const compFr = ([q, v]: readonly [number, number]) => (q === 0 ? NAMES[v]! : q === 1 ? fr.au[v]! : q === 2 ? `là à ${hourFr(v)}` : fr.thing[v]!);
const npFr = ([q, v]: readonly [number, number]) => (q === 0 ? NAMES[v]! : q === 1 ? `la personne vue ${fr.au[v]}` : q === 2 ? `la personne vue à ${hourFr(v)}` : `la personne qui avait ${fr.thing[v]}`);
const verbFr = (q: number, no: boolean) => (q === 3 ? (no ? "n'avait pas" : "avait") : no ? "n'était pas" : "était");
const linkFr = (l: Said) => { const a = cap(npFr(l.x)); return l.k === "avant" ? `${a} était là plus tôt que ${npFr(l.y)}.`.replace(/que (?=[EÉIO])/, "qu'") : l.k === "ou" ? `${a} ${verbFr(l.y[0], false)} ${compFr(l.y)} ou ${compFr(l.z!).replace(/^là /, "")}.` : `${a} ${verbFr(l.y[0], l.k === "sans")} ${compFr(l.y)}.`; };

export const suiteFr = {
  modes: {
    "les-informations-confidentielles": { short: "Partager sans tout dire", brief: "Quatre questions, cinq réponses possibles à chacune. Chaque agent sait déjà ce qui est faux, mais personne n'en sait assez.", steps: ["Choisis un tiroir et réponds juste : tes fiches de cette question deviennent publiques.", "Ou demande à quelqu'un ce qu'il garde sous cachet rouge.", "À la dernière manche, chacun écrit la solution. L'équipe gagne ensemble."], win: "Assez d'agents écrivent la bonne solution.", lose: "Trop de fiches sont restées sous cachet." },
    "le-faux-coupable": { short: "Une erreur dans le rapport", brief: "Un rapport accuse quelqu'un qui n'a rien fait. Parmi ses six étapes, une seule raisonne mal. Trouve laquelle, et pourquoi.", steps: ["Lis les six étapes. Une question juste dit si une étape tient ou sonne faux.", "Dénonce l'étape fausse, et le genre d'erreur.", "Chaque fausse alerte te coûte une part de crédit."], win: "Tu corriges tous les rapports et l'innocent rentre chez lui.", lose: "Plus de crédit, ou plus de temps : le rapport reste." },
    "le-dossier-incomplet": { short: "Des pages manquent", brief: "Un objet passe de main en main, page après page. Des pages manquent, et des copies fausses se sont glissées dans le tas.", steps: ["Une page commence là où la précédente finit : même lieu, même heure, même objet.", "Choisis un trou, puis la feuille qui s'y raccorde des deux côtés.", "Réponds juste pour la coudre. Une page fausse montre où ça casse."], win: "Tous les trous sont cousus.", lose: "Il reste un trou à la dernière manche." },
    "la-course-aux-preuves": { short: "Deux agences dans la ville", brief: "Des preuves apparaissent dans dix endroits de Port-Brume. Deux agences les cherchent, une rue à la fois.", steps: ["Va dans un endroit voisin, ou reste sur place.", "Une réponse juste t'y emmène et ramasse la preuve. Ratée, tu restes sur place.", "Cinq preuves différentes font une série. Un scellé ferme un endroit à l'autre agence."], win: "Ton agence a le plus de points à la fin.", lose: "L'autre agence en a davantage." },
    "le-code-secret": { short: "Un message chiffré", brief: "Un message est arrivé sans signature. Chaque nombre cache une lettre, toujours la même.", steps: ["Ouvre une clé avec une réponse juste : ses lettres apparaissent partout.", "Dès que tu devines le message, écris-le.", "Moins tu ouvres de clés, plus tu marques. Trois essais seulement."], win: "Tu écris le message exact.", lose: "Plus d'essais, ou plus de manches." },
    "l-infiltre": { short: "Un faux renseignement", brief: "La brigade cherche une cachette sur le plan du quartier. L'un de vous connaît déjà l'endroit et vous en éloigne.", steps: ["Consulte un collègue : une réponse juste te donne son renseignement sur la cachette.", "Les collègues loyaux disent vrai. L'infiltré penche vers son leurre.", "Au rapport final, désigne la case et la personne."], win: "Brigade : la bonne case a le plus de voix. Infiltré : la brigade se trompe.", lose: "La cachette se vide avant l'aube, ou l'on t'a compris." },
    "la-conference-de-presse": { short: "Fait, opinion ou rumeur ?", brief: "La salle est pleine, les micros sont ouverts. Trois phrases arrivent : à toi de dire ce que chacune vaut.", steps: ["Classe chaque phrase : fait vérifiable, opinion, ou rumeur sans source.", "Dis « je vérifie » quand tu doutes : cela ne coûte rien.", "Choisis un micro et réponds juste, sinon il se coupe."], win: "La confiance de la ville dépasse la barre rouge.", lose: "La salle se vide avant." },
    "le-dernier-detective": { short: "Rester debout", brief: "Tout le monde enquête en même temps. Une mauvaise accusation, ou trop de retard, et ta lampe s'éteint.", steps: ["Suis une piste pour un indice que toi seul verras.", "Accuse quand tu es sûr. Si tu te trompes, tu quittes la course.", "Une lampe éteinte peut encore souffler des indices à tout le monde."], win: "Ta lampe brûle encore après la dernière affaire.", lose: "Une fausse accusation ou des retards l'ont éteinte." },
    "le-cas-impossible": { short: "L'affaire en quatre chapitres", brief: "Qui était où, à quelle heure, avec quoi ? Un nouveau chapitre chaque semaine, une histoire en quatre semaines.", steps: ["Ouvre une enveloppe avec une réponse juste : elle contient un lien.", "Remplis le tableau : une réponse par personne, jamais deux fois la même.", "Rends le tableau. On te dira combien de cases sont justes."], win: "Le tableau est entièrement juste.", lose: "Plus d'essais, ou les manches sont finies." },
  } as Record<string, Mode>,
  variants: {
    cloisons: ["Cloisons", "Une fiche ouverte n'est lue que par tes deux voisins de table."], "a-l-oeil": ["À l'œil", "Les vérifications ne disent plus rien : tout se joue à la lecture."], brule: ["Dossier brûlé", "Le feu a mangé des détails sur plusieurs pages."], nuit: ["Nuit", "On ne voit les preuves que près de son agence."], "sans-espaces": ["Sans espaces", "Les mots sont collés les uns aux autres."],
    silence: ["Silence", "On ne sait pas qui consulte qui."], pieges: ["Phrases déguisées", "Des rumeurs habillées en faits, et l'inverse."], eclair: ["Éclair", "Des affaires plus courtes, un retard de plus permis."], "nuit-blanche": ["Nuit blanche", "Un seul essai, et une manche de moins."],
  } as Record<string, [string, string]>,
  missed: "Raté, rien ne part", held: "Pas de bonne réponse : ton équipe attend",
  spots: ["gare", "port", "marché", "théâtre", "phare", "bibliothèque", "hôtel", "pont", "jardin", "douane"] as L, spotsLong: ["la gare", "le port", "le marché", "le théâtre", "le phare", "la bibliothèque", "l'hôtel", "le pont", "le jardin", "la douane"] as L,
  proofs: ["empreintes", "photo", "lettre", "clé", "gant"] as L,
  asked: ["Qui\u00a0?", "Où\u00a0?", "À quelle heure\u00a0?", "Quel objet\u00a0?"] as L,
  steps: ["Constat", "Passage", "Témoignage", "Trace", "Habitude", "Conclusion"] as L, line: (step: number, k: number, c: Cite) => linesFr[step]![k]!(c),
  flaws: [["Après, donc à cause", "Deux choses se suivent, et on croit que l'une a causé l'autre."], ["Un cas, donc tous", "On tire une règle générale d'un seul exemple."], ["À l'envers", "« Si A alors B » ne veut pas dire « si B alors A »."], ["On dit que", "Aucune source, seulement des paroles qui circulent."], ["Le nombre qui trompe", "Le calcul a l'air sérieux, mais il ne prouve pas ce qu'on lui fait dire."]] as readonly [string, string][],
  natures: ["Fait", "Opinion", "Rumeur", "Je vérifie"] as L, natureSay: ["On peut le contrôler.", "Quelqu'un juge ou préfère.", "Personne ne dit d'où ça vient.", "Ne rapporte rien, ne coûte rien."] as L,
  lines: [
    "Le registre du port note douze bateaux hier soir. Le registre est consultable.", "Douze bateaux en une soirée, c'est vraiment trop.", "Il paraît qu'un treizième bateau est passé sans lumière.", "Le nouveau phare est le plus beau de la côte.", "Le phare mesure 31 mètres. Deux géomètres l'ont mesuré.",
    "Tout le monde dit que le phare est hanté.", "La gare a ouvert en 1904 : la date est gravée au-dessus de la porte.", "Quelqu'un m'a dit que la gare fermerait bientôt, mais je ne sais plus qui.", "Attendre son train ici est un plaisir.", "Le musée a compté 240 visiteurs samedi, d'après les billets vendus.",
    "240 visiteurs, c'est décevant pour un si grand musée.", "On raconte que le musée compterait deux fois ses visiteurs.", "Une source qui refuse de se nommer affirme que la couronne est fausse.", "Trois laboratoires ont analysé la couronne et publié le même résultat : c'est de l'or.", "Cette couronne serait mieux chez nous que dans une vitrine.",
    "L'eau bout à 100 degrés au niveau de la mer : on l'a mesuré devant nous, au thermomètre.", "La soupe du marché est meilleure que celle du port.", "Un ami d'un ami aurait trouvé une bague dans sa soupe.", "Selon la météo officielle, il est tombé 18 millimètres de pluie lundi.", "Il pleut beaucoup trop dans cette ville.",
    "On dit que la pluie efface les empreintes sur le marbre. Personne ne l'a vérifié.", "La bibliothèque prête 4 livres par personne : c'est écrit dans le règlement.", "Quatre livres, ce n'est pas assez pour les vacances.", "Des messages anonymes annoncent que les livres deviendront payants.", "Le témoin a signé sa déposition et deux agents étaient présents.",
    "Ce témoin n'a pas l'air sympathique.", "Ce témoin mentirait souvent, à ce qu'on entend dans les couloirs.", "Le pont a été fermé de 20 h à 22 h : l'arrêté est affiché à la mairie.", "Le pont aurait été fermé pour cacher quelque chose, paraît-il.", "Fermer un pont un samedi soir est une mauvaise idée.",
    "C'est un fait : personne n'enquête avec autant de talent que Madame Minuit.", "Je n'aime pas ce chiffre, mais le rapport signé indique bien 7 vols cette année.", "Un chiffre précis circule : 83 % des tableaux seraient faux. Aucune étude n'est citée.", "Toute personne raisonnable préfère le tram au bus.", "La nouvelle a été partagée mille fois, elle doit donc être vraie.",
    "Cela semble incroyable, et pourtant la vidéo et le registre donnent la même heure : 3 h 12.", "Un expert, dont nous n'avons pas le nom, confirme le complot.", "Avec un budget pareil, la mairie manque clairement d'ambition.", "Je ne l'aurais pas cru : la balance, vérifiée ce matin, affiche 3 kilos de moins.", "Il est évident que ce tableau ne mérite pas sa place au musée.",
    "Le journal d'hier le disait déjà, sans préciser d'où venait l'information.", "La même phrase a été répétée trois fois au procès ; l'enregistrement le prouve.", "Les chiffres parlent d'eux-mêmes : notre ville est la plus agréable.", "Mon voisin l'a lu sur un mur, et ma cousine l'a entendu aussi.", "Contrairement à ce qu'on croit, la lune était pleine : l'almanach officiel l'indique.",
  ] as L,
  link: linkFr,
  sides: { loyal: "Brigade", infiltre: "Infiltré" } as Record<string, string>, sideSay: { loyal: "Tes renseignements sont vrais. L'un de vous ment.", infiltre: "Tu connais la cachette. Pose un leurre, et parle comme les autres." } as Record<string, string>,
  tip: (a: 0 | 1, op: string, v: number) => { const L = a ? "la colonne" : "la rangée", n = (i: number) => (a ? "ABCDE"[i]! : String(i + 1)); return op === "avant" ? (v === 1 ? `Elle est dans ${L} ${n(0)}` : `Elle est ${a ? "à gauche de" : "au-dessus de"} ${L} ${n(v)}`) : op === "apres" ? (v === 4 ? `Elle est dans ${L} ${n(4)}` : `Elle est ${a ? "à droite de" : "au-dessous de"} ${L} ${n(v - 1)}`) : `Elle n'est pas dans ${L} ${n(v)}`; },
  seasons: [
    { title: "Le bal des masques", chapters: [
      { t: "L'invitation", x: "Des invitations identiques arrivent chez des habitués du port. Aucune n'est signée. Qui a reçu quoi, où, et à quelle heure ?", end: "Toutes les invitations sortaient de la même presse, cachée sous le théâtre." },
      { t: "La répétition", x: "On a répété un bal en secret, une nuit de semaine. Des ombres sont entrées par des portes différentes.", end: "La répétition servait à mesurer combien de temps la ville mettait à s'endormir." },
      { t: "La panne", x: "Le soir du bal, toutes les lampes s'éteignent. Quand elles se rallument, un objet manque à chaque table.", end: "La panne n'était pas un accident : quelqu'un comptait à voix basse." },
      { t: "Sous le masque", x: "Dernier chapitre. Les masques tombent, un par un, et chacun raconte une moitié de vérité.", end: "Rien n'a été volé. Le bal rendait à la ville les objets perdus depuis vingt ans." },
    ] },
    { title: "Le tram de minuit", chapters: [
      { t: "Un tram en trop", x: "Le registre compte un tram de plus que la gare. Il a pourtant pris des voyageurs.", end: "Le tram existe : il part d'une voie que les plans ne montrent plus." },
      { t: "La voie fermée", x: "On a rouvert une voie abandonnée. Ceux qui l'ont vue ne sont pas d'accord sur l'heure.", end: "La voie mène à l'ancien phare, celui que la carte a oublié." },
      { t: "Le wagon vide", x: "Le wagon est revenu vide, mais les sièges étaient encore chauds et la fenêtre ouverte.", end: "Les voyageurs étaient descendus en marche, exactement au même endroit." },
      { t: "Terminus", x: "Dernier chapitre. Tous les voyageurs du tram sont réunis dans la même pièce, avec leur billet.", end: "Le tram ramenait chaque année les anciens gardiens, pour rallumer une lampe que personne ne regarde plus." },
    ] },
  ] as readonly { title: string; chapters: readonly { t: string; x: string; end: string }[] }[],
  act: {
    share: "Ouvrir un tiroir", shareHint: (n: number) => (n ? `${n} de tes fiches deviendront publiques` : "Tu n'y as rien à ouvrir"), wallHint: (n: number) => (n ? `Tes deux voisins liront ${n} fiche${s(n)}` : "Tu n'as rien à montrer ici"), ask: "Demander à quelqu'un", askWhat: "Sur quelle question ?", sealed: (n: number) => (n ? `${n} fiche${s(n)} sous cachet` : "Plus rien sous cachet"), solution: "Ta solution", solutionHint: "Une réponse par question. L'équipe gagne si assez d'agents ont juste.", ruled: "Ce que tu as écarté", leftOf: (n: number) => (n === 1 ? "une seule réponse possible" : `${n} réponses possibles`), sealedMine: "sous cachet, toi seul le sais",
    accused: (n: string, x: string) => `Accusation : ${n} aurait pris ${x}.`, report: (a: number, b: number) => `Rapport ${a} sur ${b}`, examine: "Vérifier", examineHint: "Dit si cette étape tient, ou sonne faux.", examineBare: "Dans cette variante, la vérification reste muette.", denounce: "Dénoncer l'erreur", which: "Quel genre d'erreur ?", holds: "tient", rings: "sonne faux", cleared: "écartée", nearMiss: "bonne étape, autre erreur", credit: (n: number, m: number) => `Crédit ${n} sur ${m}`, pickStep: "Touche une étape du rapport.",
    holes: "Les pages manquantes", hole: (n: number) => `Page ${n}`, filled: "cousue", loose: "Les feuilles volantes", page: (a: string, b: string) => `Commence : ${a}. Finit : ${b}.`, burnt: "brûlé", why: ["le lieu ne se raccorde pas", "l'heure ne se raccorde pas", "l'objet ne se raccorde pas"] as L, before: "Avant le trou", after: "Après le trou", needs: "La page doit commencer comme finit la précédente, et finir comme commence la suivante.", pickHole: "Touche d'abord un trou dans le dossier.", edge: (p: string, t: string, o: string) => `${p}, ${t}, ${o}`,
    go: "Où aller ?", stay: "Rester ici", here: (p: string) => `Tu es ici : ${p}.`, stock: (l: string) => `Preuves : ${l}`, empty: "Rien ici", darkSpot: "Trop sombre pour voir", shut: "Sous scellés de l'autre agence", seal: "Poser un scellé ici", sealHint: (n: number) => `Ferme cet endroit à l'autre agence jusqu'à la fin de la manche suivante. ${n} restant${s(n)}.`, noSeal: "Plus de scellé", held: "Preuves de l'agence", missing: (l: string) => `Il manque : ${l}`, sets: (n: number) => `${n} série${s(n)} complète${s(n)}`,
    keys: "Le trousseau", key: (n: number) => `Clé ${n}`, gives: (n: number) => `Rend ${n} signe${s(n)} du message`, opened: "ouverte", write: "Écrire le message", writeHint: "Sans t'occuper des accents ni des majuscules.", writeLabel: "Le message en clair", lastKey: "Dernière manche : écris ton message.", triesLeft: (n: number) => `${n} essai${s(n)} restant${s(n)}`, wrong: "Déjà essayé", strip: "Le message",
    consult: "Consulter", consultHint: "Son renseignement sera pour toi seul.", tips: "Tes renseignements", from: (n: string) => `selon ${n}`, noTip: "Aucun renseignement pour l'instant.", lure: "Poser un leurre", lureHint: "Touche une case. Tes renseignements pousseront vers elle.", den: (c: string) => `La cachette est en ${c}.`, final: "Le rapport final", fake: "Montre une case et un visage, comme les autres. Ta réponse ne compte pas.", cell: "La case", cellHint: "Touche la case du plan.", face: "L'infiltré", clash: "contredit", fitsAll: (n: number) => `${n} case${s(n)} d'accord avec tout`,
    sort: "Trois phrases à classer", mic: "Quel micro ?", micHint: "La question viendra de cette matière.", past: "Déjà classées", said: (x: string) => `tu as dit : ${x}`, goal: (n: number, m: number) => `Confiance ${n}, il en faut ${m}`,
    whisper: "Souffler un indice", whisperHint: "Ta lampe est éteinte, mais ta réponse peut aider tout le monde.", accuse: "Accuser", accusePick: "Raye sur la scène les visages écartés : ceux qui restent sont ici.", accuseSure: "Question plus dure. Si tu te trompes, ta lampe s'éteint.", late: (n: number, m: number) => `${n} retard${s(n)}, ${m} éteignent la lampe`, shared: "Soufflés à tous", standing: (n: number) => `${n} lampe${s(n)} allumée${s(n)}`, solvedWait: "Affaire résolue. Tu peux souffler un indice en attendant.",
    envelopes: "Les enveloppes", envelope: (n: number) => `Enveloppe ${n}`, links: "Les liens", noLink: "Aucune enveloppe ouverte.", grid: "Le tableau", gridHint: "Une réponse par personne et par ligne, jamais deux fois la même.", hand: "Rendre le tableau", lastTry: "Le tableau est à rendre maintenant.", tried: (n: number, m: number) => `Dernier tableau : ${n} cases justes sur ${m}`, chapter: (n: number) => `Chapitre ${n}`,
  },
  hud: { trust: "Confiance", at: "Ici", lampsOn: "Lampes", tries: "Essais", report: "Rapport", solution: "Solution", final: "Rapport final", chapter: "Chapitre", holes: "Trous", turn: (a: number, b: number) => `affaire ${a} sur ${b}`, out: "Lampe éteinte" },
  ev: {
    declasse: (a: string, d: string, x: string) => `${a} ouvre une fiche. ${d} Pas ${x}`, cachet: "Le cachet tient bon : tes fiches restent secrètes", "sans-reponse": (o: string) => `${o} n'a pas compris ta demande`, confidence: (a: string, o: string, d: string, x: string) => `${o} se confie à ${a}. ${d} Pas ${x}`, "rien-de-plus": (o: string) => `${o} n'a rien de nouveau à te dire`, "heure-solution": "Les tiroirs se ferment. À chacun d'écrire la solution.", solutions: (n: number, t: number) => `${n} solution${s(n)} juste${s(n)} sur ${t}`,
    "marge-vide": "Cette note ne t'apprend rien", "pas-ecoute": "Ta remarque passe inaperçue", "etape-tient": (x: string) => `L'étape « ${x} » tient`, "etape-cloche": (x: string) => `L'étape « ${x} » sonne faux`, "erreur-trouvee": (x: string, k: string) => `Erreur trouvée à l'étape « ${x} » : ${k}`, innocente: (n: string) => `${n} est hors de cause`, "rapports-corriges": (a: string) => `${a} a corrigé tous les rapports`, presque: (x: string) => `L'erreur est bien à l'étape « ${x} », mais ce n'est pas ce genre d'erreur`, "mal-vu": (x: string) => `L'étape « ${x} » était bonne. Tu perds du crédit`, "plus-credible": (a: string) => `Plus personne n'écoute ${a}`,
    "tiroir-ferme": "L'aiguille casse : la page n'est pas cousue", "page-tient": (n: number) => `La page ${n} tient`, "dossier-complet": (a: string) => `${a} referme un dossier complet`, "page-casse": (n: number, w: string) => `Page ${n} : ${w}`,
    marche: (a: string, p: string) => `${a} va vers ${p}`, scelles: (a: string, p: string) => `${a} pose un scellé : ${p}`, "scelles-rates": "Le scellé ne prend pas", "sous-scelles": (p: string) => `Porte fermée par l'autre agence : ${p}`, "fouille-vaine": (a: string) => `${a} reste sur place : réponse ratée`, "deja-vide": (a: string) => `${a} arrive trop tard`, preuve: (a: string, x: string) => `${a} trouve une preuve : ${x}`, serie: (g: string) => `${g} complète une série`, "nouvelle-preuve": (p: string) => `Nouvelle preuve signalée : ${p}`,
    "code-casse": (a: string) => `${a} a lu le message`, "code-rate": (n: number) => `Ce n'est pas le message. ${n} essai${s(n)} restant${s(n)}`, "encre-effacee": (a: string) => `L'encre de ${a} s'efface`, "cle-coincee": (n: number) => `La clé ${n} se coince`, cle: (n: number) => `La clé ${n} tourne : des lettres apparaissent`, "message-lu": "Le message est lu à voix haute",
    "leurre-pose": (c: string) => `Ton leurre est en ${c}`, "leurre-rate": "Ton leurre ne prend pas : tes collègues ont entendu la vérité", consulte: (a: string, o: string) => `${a} consulte ${o}`, muet: (o: string) => `${o} n'a pas le temps de te répondre`, renseignement: (o: string, t: string) => `${o} te dit : ${t}`, "heure-rapport": "La brigade se réunit pour le rapport final", designe: (a: string, c: string, o: string) => `${a} désigne la case ${c} et ${o}`, cachette: (c: string, n: number, t: number) => `La cachette était en ${c}. ${n} sur ${t} l'avaient trouvée`, "infiltre-demasque": (a: string) => `${a} jouait double jeu, et la brigade l'a vu`, "infiltre-file": (a: string) => `${a} jouait double jeu`,
    "micro-coupe": "Le micro se coupe : personne n'a entendu ta réponse", "bien-classe": (x: string, n: string) => `« ${x} » ${n}, c'est bien ça`, "mal-classe": (x: string, n: string) => `« ${x} » C'était : ${n}`, confiance: (n: number) => `La confiance est à ${n}`, "salle-vide": (a: string) => `La salle de ${a} se vide`,
    "accusation-perdue": "Ton accusation n'a pas été entendue", "bien-accuse": (a: string) => `${a} a trouvé`, elimine: (a: string, n: string) => `${a} accuse ${n} à tort : sa lampe s'éteint`, "souffle-vide": "Ton souffle ne porte pas", souffle: (a: string, c: string) => `${a} souffle à tous : ${c}`, "trop-tard": (a: string) => `Trop de retard : la lampe de ${a} s'éteint`, "en-retard": "Tu n'as pas trouvé à temps : un retard de plus", debout: (n: number) => `${n} lampe${s(n)} brûle${s(n, "", "nt")} encore`, personne: "Toutes les lampes sont éteintes", "affaire-suivante": (n: number) => `Affaire ${n} : nouveaux visages`,
    "tableau-juste": (a: string) => `${a} rend un tableau parfait`, "tableau-faux": (n: number, t: number) => `${n} cases justes sur ${t}`, "plus-d-essai": (a: string) => `${a} n'a plus d'essai`, "indice-ferme": "L'enveloppe reste fermée", "indice-deja": "Quelqu'un venait de l'ouvrir", "indice-ouvert": (a: string, n: number) => `${a} ouvre l'enveloppe ${n}`, "chapitre-clos": (n: number) => `Le chapitre ${n} se referme`,
  },
  /** Perdu pour soi, mais résolu par une autre personne. */
  elsewhere: "Une autre personne a résolu l'affaire. À toi la prochaine.",
  reasons: { "dossier-recompose": "Le dossier est recomposé.", "dossier-eparpille": "Le dossier est resté éparpillé.", "innocent-libre": "L'erreur est corrigée, l'innocent rentre chez lui.", "innocent-accuse": "Le rapport faux est resté sur le bureau.", "dossier-relie": "Le dossier est relié, page après page.", "dossier-troue": "Il manque encore des pages.", "course-0": "L'agence Rubis a réuni le meilleur dossier.", "course-1": "L'agence Azur a réuni le meilleur dossier.", "message-dechiffre": "Le message a parlé.", "message-perdu": "Le message garde son secret.", "cachette-trouvee": "La brigade est arrivée à la bonne porte.", "cachette-perdue": "La cachette était vide à l'aube.", "ville-confiante": "La ville te croit, parce que tu vérifies.", "ville-mefiante": "La ville n'a pas été convaincue.", "dernier-debout": "Des lampes brûlent encore.", "tous-tombes": "La dernière lampe s'est éteinte.", "chapitre-resolu": "Le chapitre est résolu.", "chapitre-ouvert": "Le chapitre reste ouvert." } as Record<string, string>,
  truth: { flaw: (n: number, x: string, k: string) => `Rapport ${n} : étape « ${x} », ${k}.`, sewn: "Chaque page finit où la suivante commence.", took: (a: number, b: number) => `${a} preuves pour Rubis, ${b} pour Azur.`, code: (x: string) => `« ${x} »`, spyMe: (c: string, n: string, l: string) => `L'infiltré, c'était toi, sous le nom de ${n}. La cachette était en ${c}, ton leurre en ${l}.`, told: (o: string, t: string, lie: boolean) => `À ${o} : « ${t} ». ${lie ? "C'était faux." : "C'était vrai."}`, toldNone: "Personne n'a consulté l'infiltré : aucun renseignement ne pouvait le trahir.", spy: (c: string, n: string, l: string) => `La cachette était en ${c}, le leurre en ${l}. L'infiltré : ${n}.`, press: "Ce qui t'a échappé", pressAll: "Tu n'as confondu aucune phrase.", last: (n: string) => `Dernière personne coupable : ${n}.` },
  file: { seals: "Sceaux du Cas impossible", noSeals: "Un sceau par chapitre résolu. Quatre sceaux font une saison.", seal: (n: number) => `Chapitre ${n}` },
};

// ───── anglais ─────
const en = {
  loot: ["the theatre mask", "the lighthouse bell", "the captain's compass", "the keeper's notebook", "the station painting", "the festival crown"], place: ["the station", "the harbour", "the market", "the theatre", "the lighthouse", "the library"], thing: ["the key", "the watch", "the lantern", "the letter", "the fan", "the violin"],
};
const hourEn = (i: number) => `${6 + i} pm`;
const linesEn: typeof linesFr = [
  [
    (c) => `At 8 pm, ${en.loot[c.loot]} was in its place: the keeper's register says so. At 9 pm, the case was empty.`,
    (c) => `The wind rose at 8 pm and ${en.loot[c.loot]} vanished right after. So the wind opened the door.`,
    (c) => `The lock is not forced. So whoever took ${en.loot[c.loot]} had a key, or the door was open.`,
    () => "Of two people we asked, one heard a noise. So half the city heard the theft.",
    () => "Nobody checked, but the whole district keeps saying the theft was at midnight. Let's go with midnight.",
    () => "The museum closes at 7 pm. After that, only the people in the register were inside.",
  ],
  [
    (c) => `To steal ${en.loot[c.loot]}, you had to go through ${en.place[c.place]}. ${NAMES[c.who]} is on the visitors' list, so that settles the theft.`,
    (c) => `A ticket dated that evening, in the name of ${NAMES[c.who]}, proves a visit to ${en.place[c.place]}. It doesn't prove the theft yet.`,
    (c) => `One evening in May, ${NAMES[c.who]} was hanging around ${en.place[c.place]}. So ${NAMES[c.who]} hangs around there every evening.`,
    (c) => `Three people, questioned separately, saw ${NAMES[c.who]} near ${en.place[c.place]} at about 8:30 pm.`,
    (c) => `${NAMES[c.who]} says they were waiting for a tram. The timetable confirms a tram at 8:40 pm: this point holds.`,
    (c) => `People say ${NAMES[c.who]} knows a secret passage under ${en.place[c.place]}. Let's write the passage down as certain.`,
  ],
  [
    () => "The witness saw a figure from behind. They can't say who it was, and we write it that way.",
    (c) => `A neighbour heard from a cousin that ${NAMES[c.who]} confessed to everything. That is a confession.`,
    (c) => `Nine people out of ten think ${NAMES[c.who]} looks guilty. So there is a nine in ten chance that it's true.`,
    () => "Two witnesses give the same time without having spoken to each other. That time becomes solid.",
    () => "This witness once got a time wrong. So witnesses are always wrong.",
    () => "The witness wears glasses and didn't have them that evening. Their account counts, with care.",
  ],
  [
    (c) => `The print is 26 centimetres long, and ${NAMES[c.who]} has that shoe size, like many others. It rules out nobody of that size, and no more.`,
    (c) => `When ${NAMES[c.who]} walks, those boots leave mud. There is mud here, so it was those boots.`,
    () => "Fresh paint marks the glass. The painter confirms it was put on at 7 pm: the hand came after.",
    (c) => `${NAMES[c.who]} sneezed, then the alarm failed. So the sneeze broke the alarm.`,
    (c) => `The thread we found is red. The coat ${NAMES[c.who]} wears is grey: this thread comes from somewhere else.`,
    () => "The number of thefts doubled, from one to two. So the city is twice as dangerous for everyone.",
  ],
  [
    (c) => `Someone from the club ${NAMES[c.who]} belongs to once cheated. So the whole club cheats.`,
    (c) => `${NAMES[c.who]} needed money, like several suspects. That is a possible reason, not proof.`,
    (c) => `The notebook of ${NAMES[c.who]} holds a plan of ${en.place[c.place]}, for a guided tour. We need to check with the guide.`,
    (c) => `Everyone in a hurry runs. ${NAMES[c.who]} was running, so it was to go and hide ${en.loot[c.loot]}.`,
    (c) => `${NAMES[c.who]} had the key to ${en.place[c.place]} for work. Four other people had it too.`,
    (c) => `Since ${NAMES[c.who]} came to town, the street lamps have been going out. So ${NAMES[c.who]} is putting them out.`,
  ],
  [
    (c) => `These exhibits support each other, but none shows ${NAMES[c.who]} with ${en.loot[c.loot]}. We will need direct proof.`,
    (c) => `We have twelve pages on ${NAMES[c.who]} and two on the others. So ${NAMES[c.who]} is six times guiltier.`,
    (c) => `The evening paper already prints the name of ${NAMES[c.who]}. If it's printed, it's proven.`,
    (c) => `If ${NAMES[c.who]} had ${en.loot[c.loot]} at 8:45 pm, there must be fingerprints on it. That is what we still have to check.`,
    (c) => `A guilty person would refuse to answer. ${NAMES[c.who]} refuses to answer, so ${NAMES[c.who]} is guilty.`,
    () => "The report names its sources page by page. So anyone can read them again.",
  ],
];
const compEn = ([q, v]: readonly [number, number]) => (q === 0 ? NAMES[v]! : q === 1 ? `at ${en.place[v]}` : q === 2 ? `there at ${hourEn(v)}` : en.thing[v]!);
const npEn = ([q, v]: readonly [number, number]) => (q === 0 ? NAMES[v]! : q === 1 ? `the person seen at ${en.place[v]}` : q === 2 ? `the person seen at ${hourEn(v)}` : `the person who had ${en.thing[v]}`);
const linkEn = (l: Said) => { const a = cap(npEn(l.x)), q = l.y[0]; return l.k === "avant" ? `${a} was there earlier than ${npEn(l.y)}.` : l.k === "ou" ? `${a} ${q === 3 ? "had" : "was"} ${compEn(l.y)} or ${compEn(l.z!).replace(/^there /, "")}.` : l.k === "sans" ? `${a} ${q === 3 ? "did not have" : "was not"} ${compEn(l.y)}.` : `${a} ${q === 3 ? "had" : "was"} ${compEn(l.y)}.`; };

export const suiteEn: typeof suiteFr = {
  modes: {
    "les-informations-confidentielles": { short: "Share without telling all", brief: "Four questions, five possible answers each. Every agent already knows some answers are false, but nobody knows enough.", steps: ["Choose a drawer and answer right: your cards on that question become public.", "Or ask someone what they keep under a red seal.", "In the last round, everyone writes the solution. The team wins together."], win: "Enough agents write the right solution.", lose: "Too many cards stayed under seal." },
    "le-faux-coupable": { short: "A mistake in the report", brief: "A report accuses someone who did nothing. Of its six steps, only one reasons badly. Find which one, and why.", steps: ["Read the six steps. A right answer tells you if a step holds or rings false.", "Report the false step, and the kind of mistake.", "Every false alarm costs you some credit."], win: "You correct every report and the innocent person goes home.", lose: "No credit left, or no time: the report stands." },
    "le-dossier-incomplet": { short: "Pages are missing", brief: "An object passes from hand to hand, page after page. Pages are missing, and false copies have slipped into the pile.", steps: ["A page starts where the one before ends: same place, same time, same object.", "Choose a gap, then the sheet that joins up on both sides.", "Answer right to sew it in. A false page shows you where it breaks."], win: "Every gap is sewn up.", lose: "A gap is left in the last round." },
    "la-course-aux-preuves": { short: "Two agencies in the city", brief: "Evidence turns up in ten spots around Port-Brume. Two agencies are after it, one street at a time.", steps: ["Go to a neighbouring spot, or stay where you are.", "A right answer takes you there and picks up the evidence. A wrong one leaves you where you are.", "Five different pieces make a set. A seal shuts a spot to the other agency."], win: "Your agency has the most points at the end.", lose: "The other agency has more." },
    "le-code-secret": { short: "A coded message", brief: "A message came with no signature. Each number hides a letter, always the same one.", steps: ["Open a key with a right answer: its letters appear everywhere.", "As soon as you guess the message, write it.", "The fewer keys you open, the more you score. Three tries only."], win: "You write the exact message.", lose: "No tries left, or no rounds left." },
    "l-infiltre": { short: "A false tip", brief: "The squad is looking for a hideout on the district map. One of you already knows the place and is steering you away.", steps: ["Consult a colleague: a right answer gives you their tip about the hideout.", "Loyal colleagues tell the truth. The infiltrator leans towards a decoy.", "In the final report, name the block and the person."], win: "Squad: the right block gets the most votes. Infiltrator: the squad gets it wrong.", lose: "The hideout is empty by dawn, or they saw through you." },
    "la-conference-de-presse": { short: "Fact, opinion or rumour?", brief: "The room is full, the microphones are on. Three sentences come in: you say what each one is worth.", steps: ["Sort each sentence: a fact you can check, an opinion, or a rumour with no source.", "Say \"I'll check\" when you doubt: it costs nothing.", "Choose a microphone and answer right, or it cuts out."], win: "The city's trust goes past the red bar.", lose: "The room empties first." },
    "le-dernier-detective": { short: "Stay standing", brief: "Everyone investigates at the same time. One wrong accusation, or too many delays, and your lamp goes out.", steps: ["Follow a lead for a clue only you will see.", "Accuse when you are sure. If you are wrong, you are out of the race.", "A lamp that is out can still whisper clues to everyone."], win: "Your lamp is still burning after the last case.", lose: "A false accusation or delays put it out." },
    "le-cas-impossible": { short: "One case in four chapters", brief: "Who was where, at what time, with what? A new chapter every week, one story over four weeks.", steps: ["Open an envelope with a right answer: it holds one link.", "Fill in the grid: one answer per person, never the same one twice.", "Hand in the grid. You will be told how many boxes are right."], win: "The whole grid is right.", lose: "No tries left, or the rounds are over." },
  },
  variants: {
    cloisons: ["Partitions", "An open card is read only by the two people sitting next to you."], "a-l-oeil": ["By eye", "Checks tell you nothing any more: it all comes down to reading."], brule: ["Burnt file", "Fire has eaten details on several pages."], nuit: ["Night", "You only see evidence near your own agency."], "sans-espaces": ["No spaces", "The words are stuck together."],
    silence: ["Silence", "Nobody knows who consults whom."], pieges: ["Sentences in disguise", "Rumours dressed up as facts, and the other way round."], eclair: ["Lightning", "Shorter cases, one more delay allowed."], "nuit-blanche": ["Sleepless night", "Only one try, and one round fewer."],
  },
  missed: "Missed, nothing happens", held: "No right answer: your team waits",
  spots: ["station", "harbour", "market", "theatre", "lighthouse", "library", "hotel", "bridge", "garden", "customs"], spotsLong: ["the station", "the harbour", "the market", "the theatre", "the lighthouse", "the library", "the hotel", "the bridge", "the garden", "the customs house"],
  proofs: ["prints", "photo", "letter", "key", "glove"],
  asked: ["Who?", "Where?", "What time?", "Which object?"],
  steps: ["Finding", "Presence", "Witness", "Trace", "Habit", "Conclusion"], line: (step, k, c) => linesEn[step]![k]!(c),
  flaws: [["After, so because", "One thing follows another, and we think the first caused the second."], ["One case, so all", "A general rule drawn from a single example."], ["Back to front", "\"If A then B\" does not mean \"if B then A\"."], ["People say", "No source, only words going around."], ["The number that misleads", "The sum looks serious, but it doesn't prove what it is made to say."]],
  natures: ["Fact", "Opinion", "Rumour", "I'll check"], natureSay: ["You can check it.", "Someone judges or prefers.", "Nobody says where it comes from.", "Earns nothing, costs nothing."],
  lines: [
    "The harbour register lists twelve boats last night. Anyone can consult the register.", "Twelve boats in one evening is really too many.", "Apparently a thirteenth boat went by without lights.", "The new lighthouse is the most beautiful on the coast.", "The lighthouse is 31 metres tall. Two surveyors measured it.",
    "Everyone says the lighthouse is haunted.", "The station opened in 1904: the date is carved above the door.", "Someone told me the station would close soon, but I forget who.", "Waiting for a train here is a pleasure.", "The museum counted 240 visitors on Saturday, going by the tickets sold.",
    "240 visitors is disappointing for such a big museum.", "They say the museum counts its visitors twice.", "A source who refuses to be named claims the crown is a fake.", "Three laboratories analysed the crown and published the same result: it is gold.", "That crown would be better in our house than in a glass case.",
    "Water boils at 100 degrees at sea level: it was measured in front of us with a thermometer.", "The market's soup is better than the harbour's.", "A friend of a friend is said to have found a ring in their soup.", "According to the official weather service, 18 millimetres of rain fell on Monday.", "It rains far too much in this city.",
    "They say rain wipes fingerprints off marble. Nobody has checked.", "The library lends 4 books per person: it is written in the rules.", "Four books is not enough for the holidays.", "Anonymous messages say people will soon have to pay for books.", "The witness signed their statement and two officers were present.",
    "This witness doesn't seem very friendly.", "This witness often lies, from what you hear in the corridors.", "The bridge was closed from 8 pm to 10 pm: the order is posted at the town hall.", "Apparently the bridge was closed to hide something.", "Closing a bridge on a Saturday evening is a bad idea.",
    "It's a fact: nobody investigates with as much talent as Madame Minuit.", "I don't like this figure, but the signed report does say 7 thefts this year.", "A precise figure is going around: 83% of the paintings are fakes. No study is named.", "Any reasonable person prefers the tram to the bus.", "The news was shared a thousand times, so it must be true.",
    "It sounds incredible, and yet the video and the register give the same time: 3:12 am.", "An expert, whose name we don't have, confirms the plot.", "With a budget like that, the town hall clearly lacks ambition.", "I wouldn't have believed it: the scales, checked this morning, show 3 kilos less.", "It is obvious that this painting doesn't deserve its place in the museum.",
    "Yesterday's paper already said so, without saying where the information came from.", "The same sentence was repeated three times at the trial; the recording proves it.", "The numbers speak for themselves: our city is the most pleasant.", "My neighbour read it on a wall, and my cousin heard it too.", "Contrary to what people think, the moon was full: the official almanac says so.",
  ],
  link: linkEn,
  sides: { loyal: "Squad", infiltre: "Infiltrator" }, sideSay: { loyal: "Your tips are true. One of you is lying.", infiltre: "You know the hideout. Set a decoy, and talk like the others." },
  tip: (a, op, v) => { const L = a ? "column" : "row", n = (i: number) => (a ? "ABCDE"[i]! : String(i + 1)); return op === "avant" ? (v === 1 ? `It's in ${L} ${n(0)}` : `It's ${a ? "left of" : "above"} ${L} ${n(v)}`) : op === "apres" ? (v === 4 ? `It's in ${L} ${n(4)}` : `It's ${a ? "right of" : "below"} ${L} ${n(v - 1)}`) : `It's not in ${L} ${n(v)}`; },
  seasons: [
    { title: "The masked ball", chapters: [
      { t: "The invitation", x: "Identical invitations reach some regulars of the harbour. None is signed. Who got what, where, and at what time?", end: "Every invitation came off the same press, hidden under the theatre." },
      { t: "The rehearsal", x: "A ball was rehearsed in secret, one weekday night. Shadows came in through different doors.", end: "The rehearsal was to measure how long the city takes to fall asleep." },
      { t: "The blackout", x: "On the night of the ball, every lamp goes out. When they come back on, one object is missing from each table.", end: "The blackout was no accident: someone was counting under their breath." },
      { t: "Under the mask", x: "Last chapter. The masks come off, one by one, and everyone tells half a truth.", end: "Nothing was stolen. The ball was giving back to the city what it had lost over twenty years." },
    ] },
    { title: "The midnight tram", chapters: [
      { t: "One tram too many", x: "The register counts one tram more than the station. And yet it picked up passengers.", end: "The tram is real: it leaves from a track the maps no longer show." },
      { t: "The closed track", x: "An abandoned track was reopened. The people who saw it don't agree on the time.", end: "The track leads to the old lighthouse, the one the map forgot." },
      { t: "The empty carriage", x: "The carriage came back empty, but the seats were still warm and the window was open.", end: "The passengers had got off while it was moving, at exactly the same spot." },
      { t: "End of the line", x: "Last chapter. Every passenger of the tram is in the same room, holding their ticket.", end: "Once a year, the tram brought back the old keepers, to light a lamp nobody looks at any more." },
    ] },
  ],
  act: {
    share: "Open a drawer", shareHint: (n) => (n ? `${n} of your cards will become public` : "You have nothing to open here"), wallHint: (n) => (n ? `Your two neighbours will read ${n} card${pl(n)}` : "You have nothing to show here"), ask: "Ask someone", askWhat: "About which question?", sealed: (n) => (n ? `${n} card${pl(n)} under seal` : "Nothing left under seal"), solution: "Your solution", solutionHint: "One answer per question. The team wins if enough agents are right.", ruled: "What you have ruled out", leftOf: (n) => (n === 1 ? "only one answer possible" : `${n} answers possible`), sealedMine: "under seal, only you know",
    accused: (n, x) => `The charge: ${n} took ${x}.`, report: (a, b) => `Report ${a} of ${b}`, examine: "Check", examineHint: "Tells you if this step holds, or rings false.", examineBare: "In this variant, the check stays silent.", denounce: "Report the mistake", which: "What kind of mistake?", holds: "holds", rings: "rings false", cleared: "ruled out", nearMiss: "right step, other mistake", credit: (n, m) => `Credit ${n} of ${m}`, pickStep: "Tap a step of the report.",
    holes: "The missing pages", hole: (n) => `Page ${n}`, filled: "sewn in", loose: "The loose sheets", page: (a, b) => `Starts: ${a}. Ends: ${b}.`, burnt: "burnt", why: ["the place doesn't join up", "the time doesn't join up", "the object doesn't join up"], before: "Before the gap", after: "After the gap", needs: "The page must start the way the one before ends, and end the way the next one starts.", pickHole: "First tap a gap in the file.", edge: (p, t, o) => `${p}, ${t}, ${o}`,
    go: "Where to?", stay: "Stay here", here: (p) => `You are here: ${p}.`, stock: (l) => `Evidence: ${l}`, empty: "Nothing here", darkSpot: "Too dark to see", shut: "Sealed by the other agency", seal: "Put a seal here", sealHint: (n) => `Shuts this spot to the other agency until the end of the next round. ${n} left.`, noSeal: "No seal left", held: "Your agency's evidence", missing: (l) => `Missing: ${l}`, sets: (n) => `${n} full set${pl(n)}`,
    keys: "The key ring", key: (n) => `Key ${n}`, gives: (n) => `Gives back ${n} sign${pl(n)} of the message`, opened: "opened", write: "Write the message", writeHint: "Don't worry about accents or capital letters.", writeLabel: "The message in plain words", lastKey: "Last round: write your message.", triesLeft: (n) => `${n} ${n === 1 ? "try" : "tries"} left`, wrong: "Already tried", strip: "The message",
    consult: "Consult", consultHint: "Their tip will be for you alone.", tips: "Your tips", from: (n) => `from ${n}`, noTip: "No tips yet.", lure: "Set a decoy", lureHint: "Tap a block. Your tips will push towards it.", den: (c) => `The hideout is in ${c}.`, final: "The final report", fake: "Point to a block and a face, like the others. Your answer doesn't count.", cell: "The block", cellHint: "Tap the block on the map.", face: "The infiltrator", clash: "contradicted", fitsAll: (n) => `${n} block${pl(n)} agree${n === 1 ? "s" : ""} with everything`,
    sort: "Three sentences to sort", mic: "Which microphone?", micHint: "The question will come from this subject.", past: "Already sorted", said: (x) => `you said: ${x}`, goal: (n, m) => `Trust ${n}, you need ${m}`,
    whisper: "Whisper a clue", whisperHint: "Your lamp is out, but your answer can help everyone.", accuse: "Accuse", accusePick: "Cross out the faces you rule out on the scene: the ones left are here.", accuseSure: "Harder question. If you are wrong, your lamp goes out.", late: (n, m) => `${n} delay${pl(n)}, ${m} put the lamp out`, shared: "Whispered to all", standing: (n) => `${n} lamp${pl(n)} lit`, solvedWait: "Case solved. You can whisper a clue while you wait.",
    envelopes: "The envelopes", envelope: (n) => `Envelope ${n}`, links: "The links", noLink: "No envelope opened yet.", grid: "The grid", gridHint: "One answer per person and per line, never the same one twice.", hand: "Hand in the grid", lastTry: "The grid is due now.", tried: (n, m) => `Last grid: ${n} boxes right out of ${m}`, chapter: (n) => `Chapter ${n}`,
  },
  hud: { trust: "Trust", at: "Here", lampsOn: "Lamps", tries: "Tries", report: "Report", solution: "Solution", final: "Final report", chapter: "Chapter", holes: "Gaps", turn: (a, b) => `case ${a} of ${b}`, out: "Lamp out" },
  ev: {
    declasse: (a, d, x) => `${a} opens a card. ${d} Not ${x}`, cachet: "The seal holds: your cards stay secret", "sans-reponse": (o) => `${o} didn't understand your request`, confidence: (a, o, d, x) => `${o} confides in ${a}. ${d} Not ${x}`, "rien-de-plus": (o) => `${o} has nothing new to tell you`, "heure-solution": "The drawers close. Everyone writes the solution.", solutions: (n, t) => `${n} right solution${pl(n)} out of ${t}`,
    "marge-vide": "That note tells you nothing", "pas-ecoute": "Your remark goes unnoticed", "etape-tient": (x) => `The "${x}" step holds`, "etape-cloche": (x) => `The "${x}" step rings false`, "erreur-trouvee": (x, k) => `Mistake found in the "${x}" step: ${k}`, innocente: (n) => `${n} is cleared`, "rapports-corriges": (a) => `${a} has corrected every report`, presque: (x) => `The mistake is in the "${x}" step, but it's not that kind of mistake`, "mal-vu": (x) => `The "${x}" step was fine. You lose some credit`, "plus-credible": (a) => `Nobody listens to ${a} any more`,
    "tiroir-ferme": "The needle breaks: the page isn't sewn in", "page-tient": (n) => `Page ${n} holds`, "dossier-complet": (a) => `${a} closes a complete file`, "page-casse": (n, w) => `Page ${n}: ${w}`,
    marche: (a, p) => `${a} heads for ${p}`, scelles: (a, p) => `${a} puts up a seal: ${p}`, "scelles-rates": "The seal doesn't stick", "sous-scelles": (p) => `Door shut by the other agency: ${p}`, "fouille-vaine": (a) => `${a} stays put: wrong answer`, "deja-vide": (a) => `${a} gets there too late`, preuve: (a, x) => `${a} finds evidence: ${x}`, serie: (g) => `${g} completes a set`, "nouvelle-preuve": (p) => `New evidence reported: ${p}`,
    "code-casse": (a) => `${a} has read the message`, "code-rate": (n) => `That's not the message. ${n} ${n === 1 ? "try" : "tries"} left`, "encre-effacee": (a) => `The ink fades for ${a}`, "cle-coincee": (n) => `Key ${n} jams`, cle: (n) => `Key ${n} turns: letters appear`, "message-lu": "The message is read aloud",
    "leurre-pose": (c) => `Your decoy is in ${c}`, "leurre-rate": "Your decoy doesn't take: your colleagues heard the truth", consulte: (a, o) => `${a} consults ${o}`, muet: (o) => `${o} has no time to answer you`, renseignement: (o, t) => `${o} tells you: ${t}`, "heure-rapport": "The squad meets for the final report", designe: (a, c, o) => `${a} names block ${c} and ${o}`, cachette: (c, n, t) => `The hideout was in ${c}. ${n} of ${t} had found it`, "infiltre-demasque": (a) => `${a} was playing a double game, and the squad saw it`, "infiltre-file": (a) => `${a} was playing a double game`,
    "micro-coupe": "The microphone cuts out: nobody heard your answer", "bien-classe": (x, n) => `"${x}" ${n}, that's right`, "mal-classe": (x, n) => `"${x}" It was: ${n}`, confiance: (n) => `Trust is at ${n}`, "salle-vide": (a) => `The room empties for ${a}`,
    "accusation-perdue": "Your accusation went unheard", "bien-accuse": (a) => `${a} has found them`, elimine: (a, n) => `${a} wrongly accuses ${n}: their lamp goes out`, "souffle-vide": "Your whisper doesn't carry", souffle: (a, c) => `${a} whispers to all: ${c}`, "trop-tard": (a) => `Too many delays: the lamp of ${a} goes out`, "en-retard": "You didn't find them in time: one more delay", debout: (n) => `${n} lamp${pl(n)} still burning`, personne: "Every lamp is out", "affaire-suivante": (n) => `Case ${n}: new faces`,
    "tableau-juste": (a) => `${a} hands in a perfect grid`, "tableau-faux": (n, t) => `${n} boxes right out of ${t}`, "plus-d-essai": (a) => `${a} has no tries left`, "indice-ferme": "The envelope stays shut", "indice-deja": "Someone had just opened it", "indice-ouvert": (a, n) => `${a} opens envelope ${n}`, "chapitre-clos": (n) => `Chapter ${n} closes`,
  },
  elsewhere: "Someone else solved the case. The next one is yours.",
  reasons: { "dossier-recompose": "The file is back together.", "dossier-eparpille": "The file stayed scattered.", "innocent-libre": "The mistake is corrected, the innocent person goes home.", "innocent-accuse": "The false report stayed on the desk.", "dossier-relie": "The file is bound, page after page.", "dossier-troue": "Pages are still missing.", "course-0": "The Ruby agency put together the best file.", "course-1": "The Azure agency put together the best file.", "message-dechiffre": "The message has spoken.", "message-perdu": "The message keeps its secret.", "cachette-trouvee": "The squad reached the right door.", "cachette-perdue": "The hideout was empty at dawn.", "ville-confiante": "The city believes you, because you check.", "ville-mefiante": "The city was not convinced.", "dernier-debout": "Some lamps are still burning.", "tous-tombes": "The last lamp went out.", "chapitre-resolu": "The chapter is solved.", "chapitre-ouvert": "The chapter stays open." },
  truth: { flaw: (n, x, k) => `Report ${n}: "${x}" step, ${k}.`, sewn: "Each page ends where the next one starts.", took: (a, b) => `${a} pieces for Ruby, ${b} for Azure.`, code: (x) => `"${x}"`, spyMe: (c, n, l) => `The infiltrator was you, under the name ${n}. The hideout was in ${c}, your decoy in ${l}.`, told: (o, t, lie) => `To ${o}: "${t}". ${lie ? "That was false." : "That was true."}`, toldNone: "Nobody consulted the infiltrator: no tip could give them away.", spy: (c, n, l) => `The hideout was in ${c}, the decoy in ${l}. The infiltrator: ${n}.`, press: "What slipped past you", pressAll: "You didn't mix up a single sentence.", last: (n) => `Last guilty person: ${n}.` },
  file: { seals: "Impossible Case seals", noSeals: "One seal per solved chapter. Four seals make a season.", seal: (n) => `Chapter ${n}` },
};
