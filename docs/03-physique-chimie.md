# Physique, chimie et PCT : couverture, sources, mise en ligne

Un titre de leçon du programme donne une fiche (à retenir, exemple résolu) et un jeu à manipuler ;
quelques titres jumeaux partagent un jeu. Aucune question à taper ni case à cocher.
Contrôlé par `packages/pedagogy/tests/sciences-coverage.test.ts`.

## Couverture

| Classe | Matière | Leçons jouables | Jeux (combat final compris) | Ouverte aux élèves |
|---|---|---|---|---|
| 4e | PCT | 28 | 29 | oui |
| 3e | PCT | 42 | 43 | oui |
| Seconde | Physique / Chimie | 34 / 22 | 35 / 23 | oui |
| Première | Physique / Chimie | 65 / 27 | 67 / 29 | oui |
| Terminale | Physique / Chimie | 90 / 44 | 93 / 46 | oui |
| Form 1 | Physics / Chemistry | 48 / 34 | 49 / 35 | oui |
| Form 2 | Physics / Chemistry | 35 / 24 | 36 / 25 | oui |
| Form 3 | Physics / Chemistry | 75 / 44 | 76 / 45 | oui |
| Form 4 | Physics / Chemistry | 64 / 39 | 65 / 40 | oui |
| Form 5 | Physics / Chemistry | 60 / 50 | 61 / 51 | oui |
| Lower Sixth | Physics / Chemistry | 58 / 67 | 59 / 68 | oui |
| Upper Sixth | Physics / Chemistry | 113 / 55 | 114 / 56 | oui |
| 3e et 4e année technique (CAP) | Physique / Chimie | 13 / 14 | 14 / 15 | non |
| Brevet de technicien | Chimie | 1 | 1 | non |
| BTS 1re année | Physique / Chimie | 23 / 43 | 24 / 44 | non |
| BTS 2e année | Physique | 12 | 13 | non |
| Concours scientifiques | Physique / Chimie | 12 / 9 | 13 / 10 | non |
| **Total** | | **1 245** | **1 279** | **1 145 jeux ouverts** |

Première et Terminale : le compte additionne les séries (C, D, E, TI). Un élève ne voit que la sienne.
Les 1 184 titres relevés sur les listes nationales sont tous couverts. S'y ajoutent les notions des
programmes prepa-cm qui n'y figuraient pas (46 leçons « compléments »), les BTS et les concours.
Aucune leçon de physique ou de chimie n'a été trouvée pour la 6e et la 5e : la PCT commence en 4e.

## Situations et quêtes (25 déc. 2026)

- **Situations** : 1 280 scènes (`arcade/sciences/cas/*.ts`), quatre par notion de physique et trois par notion de chimie,
  pour les 353 notions principales des programmes. Trois profondeurs par scène : relation directe, une étape de plus,
  raisonnement inverse ou comparaison. Chaque leçon d'une classe ouverte a son jeu « en situation » (code `…-cas`) et les
  exercices correspondants. Une scène s'ajoute à la fin de sa liste : son rang fait partie de son nom.
- **Quêtes** : 12 en physique, 12 en chimie (`arcade/sciences/quetes/*.ts`), cinq étapes, mêmes nombres du début à la fin.
  Chaque matière de chaque classe ouverte en a au moins deux ; une série n'a jamais deux fois la même.
- **Choix de l'exercice** : une leçon donne l'exercice le moins fait par l'élève à son niveau, le jeu de base d'abord.
- **Contrôles** : `tests/sciences-cas.test.ts` (deux langues, juste accepté, faux refusé, niveaux vraiment différents),
  `tests/sciences-coverage.test.ts` (au moins trois situations par leçon ouverte), `apps/web/tests/sciences-situations-load.test.ts`
  (chargement : rien de ce qui est en ligne ne bouge).
- **Relecture** : chaque scène relue deux fois par des sessions différentes, pas encore par un enseignant. À lui montrer d'abord :
  doses de chaux (quête `sol`), modèle de désinfection (quête `eau`), limites de bruit et doses de rayonnement, règles de sécurité.

## Sources

- Francophone et anglophone : progressions nationales 2024-2025 de physique et de chimie, cameroongcerevision.com.
- 3e et 4e année technique : fiches de progression harmonisées PCT 2021-2022, sujetexa.com.
- BTS : descriptifs officiels du MINESUP, volumes 1, 2, 5 et 6, lus en partie (agriculture, conseil
  agropastoral, électrotechnique, énergie renouvelable, instrumentation, restauration, sciences infirmières).
- Brevet de technicien et concours : programmes prepa-cm intégrés dans P2.

Les PDF ont été lus par extraction de texte, sans contrôle à l'œil page par page. Les noms de chapitres
francophones sont des regroupements courts des modules officiels.

### Ce que les sources ne donnent pas

- **Technique** : aucune liste de leçons lisible pour les 1re et 2e années, la Seconde technique, les
  séries F, MA, MEB, IH, CI et l'enseignement technique anglophone (TVE).
- **BTS** : les autres filières ne sont pas relevées. La base n'a pas de filières en BTS : les sujets de
  toutes les filières lues sont ensemble dans la classe.
- Titres illisibles ou absents : Upper Sixth chimie semaine 8 et thème 13 (aluminium), Form 4 chimie 7.1
  (tronqué), Form 5 chimie semaine 36, Lower Sixth physique module 2, Form 2 physique chapitres 7, 8, 20
  et 21, Seconde physique semaine 15, Première C/D/E chimie semaine 28, Terminale C/E physique leçon 23.
- Upper Sixth physique, chapitres 3.2 et 3.3 : sans titre dans la source, nommés par nous.
- Seconde : la liste est celle des séries C et E, montrée à toute la Seconde (pas de séries en base).

### Gestes de laboratoire pratiqués seulement en partie

Mesure de g par chute libre, mesure d'un angle de contact ou d'une tension superficielle, charge par
action chimique, pouvoir des pointes, champ terrestre et champ d'un aimant en U.

## Relecture

Les 557 types de jeux ont été relus par cinq relectures indépendantes (calculs refaits, associations
jugées une par une), sur des tirages d'exemple. Environ 130 défauts corrigés. Cette relecture est
automatisée : **aucun enseignant n'a encore relu ces contenus**.

## Où est le code

- `packages/pedagogy/src/arcade/sciences/` : programmes (`programmes-*.ts`), générateurs (`gen-*.ts`), passage en chapitres (`build.ts`).
- `packages/pedagogy/src/labo.ts` : plateaux et correcteurs ; `apps/web/src/components/learning/labo/` : leur affichage.
- `packages/db/prisma/seed-jeux.ts` : `seedSciences`.

## Mise en ligne

Faite le 25 déc. 2026 (main f55355c) : 1 279 jeux et 8 665 exercices chargés, 295 chapitres et
1 145 jeux publiés dans les classes ouvertes, 44 chapitres et 134 jeux laissés en relecture (technique,
BTS, concours). Jeux de maths, comptes, parties, tentatives et XP inchangés (empreintes comparées).
Point de restauration : branche Neon `avant-physique-chimie-2026-12-25`.

Le chargement (`packages/db/prisma/sciences-au-deploiement.ts`) a été retiré du build ensuite. Il
n'écrit rien s'il manque une matière ou une série, ne touche à aucun jeu existant et ne s'exécute
qu'une fois (`apps/web/tests/sciences-load.test.ts`). Aucune migration.

## Ouverture des classes techniques, BTS et concours (préparée le 25 déc. 2026)

`packages/db/prisma/ouverture-au-deploiement.ts` publie les 95 chapitres et 478 jeux (maths, physique,
chimie) de ces classes, met à jour leurs fiches de maths, puis publie les programmes CM-TECH, CM-BTS et
CM-CONCOURS. Chaque avis cite l'accord de maek. Essais : `apps/web/tests/ouverture.test.ts` et
`apps/web/e2e/14-ouverture.mjs`.

| Classe | Maths | Physique | Chimie | Jeux |
|---|---|---|---|---|
| CAP | 13 leçons | 13 | 14 | 85 |
| Première technique | 15 | aucune | aucune | 36 |
| Terminale technique | 13 | aucune | aucune | 35 |
| Brevet de technicien | 11 | aucune | 1 | 30 |
| BTS 1re année | aucune | 23 | 43 | 129 |
| BTS 2e année | aucune | 12 | aucune | 24 |
| Concours niveau BEPC | 13 | aucune | aucune | 40 |
| Concours niveau Bac | 34 | 12 | 9 | 99 |
| Concours niveau licence | aucune | aucune | aucune | 0, classe cachée |

Mise en ligne en trois envois sur main, après une branche Neon de restauration : 1) le code (sans effet tant
que les programmes ne sont pas publiés, et la classe vide est déjà filtrée) ; 2) le chargement ajouté à la fin
du script `build` racine ; 3) son retrait.
Retour arrière : repasser les trois programmes à IN_REVIEW ferme ces classes sans rien perdre.
