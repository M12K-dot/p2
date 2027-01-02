# Un univers en volume : le guide

maek a validé le style de La Cible le 1er janvier 2027 : vraie 3D, lumières, flou de mouvement, gestes. Ce guide dit comment refaire
un autre univers au même niveau, sans qu'il ressemble à La Classe Furtive. La Cible sert d'exemple : `packages/game/src/furtive-3d/cible.ts`.

**Ce qui ne change pas.** Les règles du serveur. Un raté ne lance rien et n'enlève rien : à l'image aussi, l'objet retombe, personne n'est
touché. La scène ne décide de rien, elle raconte les faits. La version dessinée reste entière : c'est « Classique »,
au choix de l'élève (section 13). Aucun paquet nouveau sans question.
Aucun modèle, image ou son pris ailleurs : tout est dessiné par notre code, noms et personnages originaux.

## 1. Où sont les choses

| Dossier | Ce qu'il contient | Qui l'écrit |
|---|---|---|
| `packages/game/src/trois-d/` | le socle : rendu, matière, lieu, effets, scène de base, personnages, gestes, sons, niveaux d'image, montage | commun, on n'y met rien d'un univers |
| `packages/game/src/<univers>-3d/` | les scènes, le catalogue (`index.ts`), les mots qui surgissent et la liste des modes (`types.ts`), `fichiers.ts` (écrit par l'atelier) | ton univers |
| `packages/game/atelier/` | l'atelier : formes (`maille.ts`), cuisson de la lumière (`lumiere.ts`, `cuisson.c`), rangement (`paquet.ts`) | commun |
| `packages/game/atelier/<univers>/` | tes volumes, et `index.ts` qui exporte `FICHES` | ton univers |
| `packages/game/banc3d/` | le banc d'images : les vraies scènes, sans navigateur | commun ; ajoute ta ligne dans `UNIVERS` (`outils.mts`) |
| `apps/web/src/components/univers/volume/` | l'écran de jeu commun : scène, points, gestes, question, jauge, décompte | commun |
| `apps/web/src/components/univers/<univers>/volume/` | ton thème, tes commandes, tes mots | ton univers |
| `apps/web/apercu/<univers>/` | ta copie privée, à essayer sur un téléphone | ton univers |
| `apps/web/public/univers-3d/<univers>/` | les fichiers 3D | l'atelier |

Une chose du socle te manque ? Écris-la dans ton dossier, et dis-le à la conversation du socle : elle la remontera pour tous.
Ne corrige pas le socle chez toi, sinon quinze branches le changent en même temps.

## 2. Les commandes

    npm run atelier -w @p2/game -- <univers> [fichier ...]                       # fabrique les fichiers 3D (gcc)
    packages/game/banc3d/lance.sh partie.mts <univers> <mode> <dossier> 390x844 haute choix
    packages/game/banc3d/lance.sh partie.mts <univers> <mode> <dossier> 390x844 haute recit:12     # RATE=1, CHERCHE=<fait>, PAS=0.3
    packages/game/banc3d/lance.sh perso.mts <univers> <fichier> <sortie.png> [postures]           # planche des postures
    npx tsx apps/web/apercu/construit.mts <univers> <dossier>                    # la copie privée
    packages/game/banc3d/lance.sh monte.mts <dossier de la copie> <univers> <mode>                # la copie construite, du chargement à la sortie
    npx vitest run tests/trois-d.test.ts                                         # dans packages/game ; ajoute ton univers à `UNIVERS`

**La copie privée pose toutes les sortes de questions du site** (version 2 du socle) : une réponse, une forme imposée (`shape`), une copie à juger
(`copy` : ta page reçoit `v.copy` et envoie `{ fair: true ou false }`), et la même question toute la partie (`same`). Avant, `copy` et `same`
devenaient sans bruit une question ordinaire. Une sorte que la copie ne connaît pas arrête maintenant la vérification des types et la partie, avec son
nom : ajoute-la dans `tire` et `SORTES` de `outils/arbitre.ts`. `defi` (les cartes des Cent Cartes)
y est déclaré, mais n'a pas encore sa copie privée. Ton écran doit savoir montrer une copie à juger si un de tes modes en demande : voir `Copie` dans `trois-epreuves/play.tsx`.

Le banc tourne sur un processeur : ses images sont justes, sa vitesse ne dit rien d'un téléphone.

## 3. Une scène

Une scène hérite de `SceneVolume` (`trois-d/scene.ts`) et écrit cinq choses. Tout le reste (caméra, tremblement, file des récits, débris,
particules, ralenti, écran qui change de forme, libération) est déjà là.

```ts
export class MaScene extends SceneVolume<MonModele, MesSons, MesMots> {
  constructor(r, private packs, m, o) { super(r, m, o); this.lieu = monteLieu(r, this.s, this.c, packs.salle, this.temps, MON_LIEU); /* … */ this.pose(); this.coupe(); }
  protected pose() {}                    // range tout d'après l'état, sans animer. Rappelée souvent : elle doit pouvoir l'être.
  protected vueDe(): Camera {}           // le cadre voulu : choix, question, attente, fin, geste en cours, écran large ou haut
  protected bouge(dt, t) {}              // à chaque image
  places(): Place[] {}                   // les points à toucher, dans l'ordre où la page les nomme (`this.placeDe(v, rayon, vu)`)
  protected async raconte(faits, next) {} // les faits du serveur, un par un, avec la caméra
  protected async arrive() {}            // l'entrée, pendant le décompte (3 secondes au plus)
  protected range() {}                   // libère ce que tu as créé sans `this.tient(…)`
}
```

- **Raconter** : `this.conduit()` prend la caméra, `this.va({ p, c, f }, ms)` la déplace, `this.plan(de, a, ms)` coupe puis glisse,
  `this.an.joue(ms, f)` anime, `this.an.ralentit(0.2, 400)` ralentit le temps. Impact : `frappe` (zoom flou), `secoue`, `eclats`, `lumiere`,
  `fumee`, `onde`, `voile`, `lache` (un objet tombe pour de vrai), `dis` (la page écrit un mot à cet endroit).
- **Durée** : mon action 4 à 7 secondes, un raté 3 secondes au plus, jamais plus de 12 pour une manche à huit. Les autres agissent ensemble.
- **Cadrer** : `this.champ(demi-largeur, demi-hauteur, distance)` donne l'angle qui montre toujours ce rectangle. Pense le téléphone tenu droit
  d'abord : la question couvre le bas (60 %), la caméra décale déjà l'image, mais le sujet doit tenir dans un carré.
- **Un raté** : l'objet du joueur retombe ou s'éteint chez lui. Rien ne vole vers la cible, aucune jauge ne bouge.

Catalogue (`index.ts`) : `charge` nomme les fichiers de chaque mode, `poids` leur total en octets. Le moteur 3D n'est chargé qu'à
l'ouverture du jeu. Les pages n'ont le droit d'importer que `trois-d/types`, `trois-d/gestes` et `trois-d/son` (un essai le surveille) ;
pour le reste, `import type`.

## 4. Un lieu, sa lumière

Dans l'atelier, on bâtit en mètres avec `boite`, `tour` (tournage), `tuyau`, `plaque`, `tore`, `pan` (grand plan découpé) et `sdf` + `sculpte` +
`allege` pour tout ce qui est organique. Chaque volume porte sa matière par sommet : couleur, rugosité, métal, lueur, usure, motif. Une pièce est
donc un seul appel de dessin : **un décor tient en trois pièces** (`sol`, `murs`, `objets`).

La lumière est **cuite** par `eclaire(jeu, lampes, rayons, couleurs des surfaces peintes)` : lampes, fenêtres, néons (`motif lueur`) et leurs rebonds.
En jeu il ne reste qu'une vraie lampe, celle qui fait les ombres, écrite dans le fichier du décor (`plus: { lampe }`). `teinte` colore toute la salle
d'un coup : alarme, nuit, orage.

Trois surfaces peintes par nuanceur au chargement, pour le grand détail sans rien télécharger : `sol` (se répète), `mur`, `toile`
(motifs `sol`, `mur`, `toile`). `PlanLieu` (`trois-d/lieu.ts`) les décrit, avec les rais de lumière, la poussière et les marquages.

**Étalonnage** : `r.grade` règle exposition, contraste, saturation, teinte des ombres et des lumières, vignette, halo, grain. C'est la signature de
l'univers : écris-la en premier, sur une boîte grise et un personnage.

## 5. Des personnages

`Personnage` (`trois-d/personnage.ts`) : des segments calculés, aucun squelette à charger. Il prend une posture (`passe("assis")`), regarde un point
(`vise`), marche (`await p.va(point, 1.3)`), tient un objet (`p.mains[1].add(objet)`). Dix-neuf postures communes, et **chaque univers écrit les siennes** :
une posture est une fonction qui place le buste, la tête et les deux mains. C'est là que se joue sa façon de bouger.

- Le corps se dessine dans l'atelier : pièces `torse`, `bras`, `avant`, `cuisse`, `tibia`, `tete`, `yeux-*`, `cheveux-*`, chacune pendue à son articulation
  le long de -Y. Autres proportions : donne un `Squelette`. Autres créatures : n'hérite pas, anime tes pièces avec des `Ressort`.
- Les couleurs propres à chacun passent par `CANAL` (quatre teintes réservées dans l'atelier, remplacées en jeu).
- **Ne reprends pas les élèves de La Classe Furtive** (masque, écharpe, cartable). Refais un corps, une tête, des habits à ton univers.
- Pièce `sourire` montrée dans les postures heureuses : une victoire bouche fermée fait peur.
- **La peau passe par le motif `peau`** (`p: "peau"`), mains comprises : elle ne prend ni crasse ni grosse ombre cuite, et la lumière de trop est retenue. Un
  visage presque noir, taché, aux yeux blancs et à la bouche rouge se lit comme une caricature blessante : agrandis un visage de près, dans la scène la plus
  sombre et dans la plus claire, et vérifie qu'on voit un brun naturel, des traits doux, des iris larges. Varie les teintes. Pas d'écharpe ni de col blanc sous
  le menton : vu de haut, on lit une barbe. Même règle pour un public simplifié.
- **Une victoire par jeu.** Les bras levés partout se remarquent tout de suite. Écris tes fins en postures (`furtive-3d/victoires.ts` en donne douze : salut au
  large, bras en ailes, mains sur les hanches, révérence, danse, rangée qui se balance…) et cite-les dans `heureux` pour que le visage sourie.
- Des carrures différentes : une échelle en hauteur et en largeur par élève suffit (`CARRURES`). Un camarade juste devant la caméra s'efface (`degage`).
- `basV` est la part couverte par la question, jamais par les commandes du choix : il vaut 0 pendant le choix.
- Les commandes du choix : rien à faire. L'écran commun mesure leur place, et la caméra monte ou recule juste assez pour qu'aucun point de
  `places()` ne soit dessous (`trois-d/cale.ts`). Elle ne bouge pas si tout se voit déjà, ni pendant un geste. Mets donc tes commandes dans
  `commande`, et n'écris pas une deuxième correction. Si ta scène retient elle-même un point au bord de l'écran, retiens-le au-dessus de
  `panneau` (voir `bord` dans `furtive-3d/traque.ts`).
- Lieu sombre : `this.c.visage.value` éclaire la peau seule (0,13 d'office ; 0,34 au Conseil des Élites). Le décor garde son ambiance.
- Une ombre se lit sans contexte : un bras levé avec un outil ressemble à une bagarre. Montre un geste calme, avec un objet reconnaissable.

## 6. Les gestes

`trois-d/gestes.ts`, choisis un geste par mode et change d'un mode à l'autre : `tendre`, `lancer`, `glisser`, `maintenir`, `frotter`, `toucher`. La page
les lit, la scène les montre : `this.viseur` donne le doigt et `force` (0 à 1), `this.accroche` le point pris. L'objet du joueur doit bouger sous le
doigt dès la première image : un arc se courbe, une porte s'ébranle, une carte suit la main.

Toucher un point le choisit, le toucher encore le joue, et chaque point est un vrai bouton (Tab, flèches, Entrée) : c'est gratuit si `points()` de ta page
suit l'ordre de `places()`. Un `glisser` a besoin de places `source` ; prévois alors un autre chemin au clavier.

Trois options de la page d'un mode (version 2, `furtif/volume/modes.ts` en exemple) : `geste` peut dépendre du moment (une fonction) ; `glisse(at, de, c)`
dit quel choix fait un objet posé sur un point ; un point marqué `zone: true` est une surface (une salle, une place) : il n'a qu'une étiquette,
et un anneau seulement quand on le vise. Pour un brouillon rapide de l'atelier : `BROUILLON=1`, à refaire sans avant de livrer.

## 7. L'écran

`EcranVolume` (`components/univers/volume/ecran.tsx`) reçoit tes morceaux : `tete`, `commande`, `attente`, `question`, `fin`, `chargement`, et un `theme`.
Le thème est une classe qui pose des variables (`--v-nuit`, `--v-accent`, `--v-vif`, `--v-fiche`, `--v-lettres`, découpe des papiers) : la liste est en tête de
`volume.css`. Garde la police, les papiers et les boutons de ton univers ; `furtif/volume/` montre comment (`modes.ts` décrit un mode en quelques fonctions).
La question s'ouvre par-dessus l'action, qui reste visible. Une réponse juste se ferme seule après une seconde, une erreur garde sa correction.

## 8. Le budget d'une scène

| | Haute | Moyenne | Légère |
|---|---|---|---|
| Triangles à l'image, ombres et reflet compris | 550 000 | 400 000 | 200 000 |
| Appels de dessin | 160 | 120 | 80 |
| Personnages (`r.r.agents`) | 8 | 6 | 4 |
| Lampes à ombre | 1 | 1 | 1 |

- **Téléchargé : moins de 800 Ko par partie**, tous fichiers compris (un essai le refuse au-delà), plus le moteur 3D, 170 Ko, une seule fois.
  Un décor 150 à 250 Ko, un jeu de personnages 200 à 260, l'objet principal 150 à 250.
- Textures : aucune image. 1 sol de 1024, 1 mur de 2048, 1 grain de 512, peints au chargement, moitié moins en léger.
- Beaucoup d'objets pareils : `InstancedMesh`, ou une seule pièce fondue (`fusionne`). Pas vingt `Mesh`.
- `moyenne` est le niveau d'un téléphone courant, `legere` celui d'un Android modeste : ni reflet, ni flou, ni lissage. La scène doit y rester belle :
  compose avec la lumière cuite et la silhouette, jamais avec les effets.
- Ne crée rien à chaque image (ni matière, ni géométrie, ni nuanceur). Une matière par famille, partagée.

## 9. Quinze univers, quinze identités

Même qualité de lumière, mais rien d'autre en commun. Pars de ce que ton univers a déjà, dessiné, et traduis-le en matière et en lumière. Ces directions sont
un départ, pas une règle : elles servent surtout à ce que deux univers ne tombent pas au même endroit.

| Univers | Lumière | Matières et décor | Caméra et corps |
|---|---|---|---|
| La Classe Furtive | nuit, une poursuite chaude, lune bleue | tôle émaillée usée, papier, parquet, encre noire | à l'épaule, basse ; furtifs, accroupis, rapides |
| La Sélection | fournaise : lave orange par-dessous, fumée | basalte, métal brossé, lignes peintes | grand angle au ras du sol ; athlètes, appuis larges |
| Les Trois Épreuves | aube brumeuse, soleil rasant | bois brut, corde, pierre moussue, papier washi | longs travellings latéraux ; trois silhouettes qui se répondent |
| L'Académie des Sceaux | crypte, sceaux lumineux seuls dans le noir | marbre sombre, cire, or gravé | symétrique, lente ; gestes des mains amples |
| Le Bureau des Ombres | persiennes, une lampe de bureau, pluie | bois verni, cuir, fumée, presque sans couleur | plans fixes de film noir ; immobiles, regards |
| L'Âge de l'Étincelle | plein jour, arcs électriques bleus | cuivre, verre soufflé, roche, plantes | machine vue de près ; bricoleurs, outils en main |
| Le Royaume des Règles | vitraux, taches de couleur au sol | pierre claire, velours, émail héraldique | plongée d'échiquier ; cour raide, saluts |
| Le Grand Comptoir | fin d'après-midi de grand hall, lustres | papier saumon gravé, laiton, comptoirs, guichets | frontale, à hauteur de guichet ; gestes de commis |
| Le Grand Plateau | midi, ombres nettes, sable clair | galets polis, sable ratissé, eau mince | vue de haut inclinée ; cairns, pas d'humains |
| Le Domaine | bougie dans la main, le reste noir | terre, grille, toile, racines | près de la flamme, portée courte ; hésitants |
| L'Atelier d'Or | four ouvert, reflets liquides | or, argile, outils, étincelles | table d'orfèvre, très près ; mains au travail |
| Six sur le Terrain | projecteurs de salle, trois encres | trame de points, rideau de presse, caoutchouc | caméra de retransmission, rapide ; sauts, élans |
| Les Cent Cartes | soleil du matin sous un auvent | perles cobalt et corail, kaolin, raphia | au-dessus du tapis ; mains et oiseau |
| Les Cités Libres | soleil du soir au-dessus des nuages | papier plié, toile, cordages | survol, dioramas ; figurines de papier |
| Le Lycée Sang-Froid | néon froid, ville de nuit derrière la vitre | verre, laque rouge, tissu d'uniforme | face à face, longue focale ; micro-gestes |

Deux épreuves avant de bâtir quinze modes : l'image en vignette de 100 pixels se reconnaît sans le titre ; passée en gris, elle ne se confond pas
avec La Cible. Et dans un même univers, **chaque mode a son geste et sa mise en scène** : pas quinze fois le même décor avec un autre objet au milieu.

## 10. Mes erreurs, pour ne pas les refaire

- **Visages** : yeux blancs et lisses qui luisent, masque gris, peau trop sombre sous la lampe. Il faut un iris, un point de lumière, un sourire, et une lampe
  devant les visages pour les gros plans (`this.gain` et la poursuite déplacée dans la victoire).
- **Trop d'étincelles** : elles cachent l'impact. Une seule lumière forte, une trentaine d'éclats, l'objet touché reste lisible.
- **Flou partout** : le flou de mouvement se voit quand la caméra file, pas quand elle respire. Coupe franche avant un saut (`this.coupe()`), sinon traînée.
- **Une valeur écrasée à chaque image** : changer `lampe.intensity` dans un récit ne sert à rien si `bouge` la recalcule. Passe par un multiplicateur.
- **Premier temps négatif** : la première image arrive avant l'heure de départ. Le socle borne `dt`, ne le refais pas toi-même.
- **Téléphone lent** : sans borne haute à `dt`, le jeu passe au ralenti. Elle est à 0,1 seconde, garde tes animations stables jusque-là.
- **La jauge** baissait après le récit : elle doit baisser au moment du coup (`dis` avec un nombre, la page suit).
- **La question trop courte** : la feuille prend la hauteur de son contenu, et la caméra s'y adapte. Ne fixe pas de hauteur.
- **Détails trop fins** : sous 2 cm, un volume ne se voit pas sur un téléphone et coûte ses triangles.
- **Creux bouchés** : l'occlusion se calcule toutes pièces en place ; une pièce qui part laisse voir un fond noir. Prévois ce qu'il y a dessous.
- **Contours qui crénèlent** en léger : évite les grilles, les fils et les rayures fines dans les fonds.
- **Juger trop tôt** : une image fixe réussie peut bouger mal. Regarde toujours le récit en douze images, réussi puis raté, droit et couché.

## 11. Juger une image

Regarde-la à la taille d'un téléphone, puis en vignette. Non à une seule ligne : on refait.

1. En une demi-seconde, je vois **quoi toucher** et qui je suis.
2. L'image a **trois plans** : quelque chose tout près, le sujet, un fond. Le sujet est le plus clair ou le plus contrasté.
3. Une **lumière principale** se devine, et une seconde, d'une autre couleur, découpe les silhouettes.
4. Les objets **touchent le sol** : ombre de contact, poids, reflet.
5. Les **matières se distinguent** sans couleur : métal, tissu, bois, peau.
6. C'est **cet univers** et pas un autre ; c'est **ce mode** et pas son voisin.
7. Les visages sont vivants, les mains tiennent vraiment leur objet, aucun membre ne traverse un corps.
8. La réussite se sent en trois temps : élan, impact, conséquence. Le raté se comprend sans honte, et rien ne part.
9. Avec la question ouverte, l'action reste visible. Rien d'important sous le haut de l'écran ni sous le pouce.
10. En léger, sans flou ni reflet, elle reste belle.

## 12. Avant de dire qu'un mode est prêt

- Les images du banc regardées une par une : choix, geste, question, récit réussi, raté, victoire, défaite ; 390 × 844 et 1280 × 720 ; haute et légère.
- `monte.mts` sur la copie construite : chargement, entrée, points vus, raté sans effet, réussite, sortie propre.
- L'écran vu dans un vrai navigateur (images figées, `IMAGES=…`) : choisir, répondre, se tromper, finir, en français et en anglais, et avec « réduire les animations ».
- Essais et types passés, poids sous 800 Ko, et la version Classique inchangée.
- L'essai à deux versions (section 13) passé dans chaque mode, et ses parties rejouées dans les vraies scènes.

## 13. « 3D » ou « Classique » : les deux versions

L'élève choisit à sa première partie, et change quand il veut : au salon, en pleine partie, dans la fenêtre « Quitter », sur la page du mode.
Le choix reste sur l'appareil (`p2-univers-version`), rien en base. Le serveur ne sait pas qui joue en quoi : mêmes règles, mêmes points, mêmes
salons, mêmes attentes. Sans WebGL 2, ou si la 3D lâche, la partie continue en Classique, à la même manche, avec une phrase simple.

**Ouvrir un univers en 3D, ou revenir en arrière** : sa ligne dans `apps/web/src/lib/univers-3d.ts`. Sans elle, tout le monde joue en Classique et aucun
choix ne se montre. C'est aussi le retour : enlever la ligne, pousser, rien d'autre.

**Dans ton `play.tsx`** (modèle : `furtif/play.tsx`) :

1. `useVersion({ possible, charge, libre, avance })`. `possible` : l'univers est ouvert en 3D, ce mode est dans ton `MODES_3D`, la partie n'était pas finie en
   arrivant. `charge` : `() => import("./volume/ecran")…`, toujours un import dynamique, sinon la 3D part chez ceux qui jouent en Classique. `libre` : rien
   n'est raconté ni envoyé en ce moment ; un changement demandé trop tôt attend. `avance` : au salon, charge les fichiers du mode (`precharge`).
2. `<ChoixVersion>` si `jeu.demande`, `<ReglageVersion>` au salon, `<BoutonVersion>` dans l'en-tête des deux écrans, `<ReglagesJeu>` dans la fenêtre « Quitter »,
   `<VersionAvant>` sur la page du mode, `jeu.mot` avec tes autres messages, `jeu.repli` pour `onRepli`.
3. Le choix en cours, la question, la réponse commencée et les manches à raconter vivent dans la page, jamais dans un des deux écrans.
4. Les couleurs et la police se règlent avec les variables `--ver-…` de `version.css`.

**Le temps.** Un récit en 3D dure plus longtemps. Chaque manche à durée limitée compte donc `RECIT` secondes de plus (`server/univers/service.ts`), pour tous. Ton plus
long récit ne doit pas le dépasser : mesure avec `banc3d/durees.mts`. S'il est plus long, raccourcis le récit, n'allonge pas le temps.

**L'essai à deux versions.** `apps/web/tests/deux-versions.ts` est commun : vrai service, vraie base, deux élèves dans la même partie, l'un en 3D, l'autre en Classique,
jusqu'au bilan, avec réussites et ratés, et un changement de version de chacun en pleine question. Copie `furtif-deux-versions.test.ts`, change les imports, l'écran et les
modes. L'essai trouve tes boutons par leurs marques : `data-valider` (lancer le choix), `data-suite` (fermer la correction), le formulaire `id="coup"`. Ensuite, rejoue dans les
vraies scènes ce que l'élève en 3D a reçu :

    TRACES=/tmp/traces npx vitest run <univers>-deux-versions                     # dans apps/web, base locale allumée
    banc3d/lance.sh rejoue.mts <univers> <mode> /tmp/traces/<mode>.json           # dans packages/game ; NUMERO=1 : après le changement de version
