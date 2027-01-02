# Couverture CM2 → Terminale, deux sous-systèmes : carte, écarts du modèle, plan révisé

Statut : proposition à valider par Maek. Aucun contenu produit à grande échelle, aucune migration appliquée.

## 1. Carte des niveaux et séries

Chaque ligne indique sa source. « Non vérifié » = trouvé seulement sur un site tiers ou pas trouvé du tout.

### Sous-système francophone

| Cycle | Classes | Examen | Source |
|---|---|---|---|
| Primaire (6 ans) | SIL, CP, CE1, CE2, CM1, **CM2** | CEP | Guide IQAS Cameroun, gouv. de l'Alberta (mai 2025) pour la durée et le CEP ; noms des classes non vérifiés dans un texte MINEDUB |
| Secondaire général, 1er cycle (4 ans) | 6e, 5e, 4e, 3e | BEPC | IQAS Alberta |
| Secondaire général, 2nd cycle (3 ans) | 2nde, 1ère, Tle | Probatoire (fin de 1ère), Baccalauréat (Tle) | IQAS Alberta |
| Séries scientifiques | C, D, E « Mathématiques et techniques » (arrêté MINESEC du 17 mars 2022), TI | | Cameroon Tribune, 25 mars 2022 |
| Séries littéraires | A1 à A5, ABI (A4 bilingue) ; AC et SH depuis 2019 dans certains établissements | | Cameroon Tribune, 25 mars 2022 |
| Série B | B | | IQAS Alberta (liste des séries) |
| Technique (4 + 3 ans) | CAP, Probatoire technique / BT, Bac technique | | IQAS Alberta ; liste détaillée des séries (F1–F8, G, etc.) non vérifiée |

### Sous-système anglophone

| Cycle | Classes | Examen | Source |
|---|---|---|---|
| Primary (6 ans) | Class 1 à **Class 6**, en Levels I (1–2), II (3–4), III (5–6) | FSLC | IQAS Alberta ; MINEDUB « Cameroon Primary School Curriculum, English Subsystem » (2018) |
| Secondary, 1er cycle (5 ans) | Form 1 à Form 5 | GCE O Level | IQAS Alberta |
| High school (2 ans) | Lower Sixth, Upper Sixth | GCE A Level | IQAS Alberta ; filières Arts A1–A5 et Sciences S1–S5 |
| Technique | Technical O / A Level, ITC, ATC, APC | | Décret de 2019 sur le GCE Board (prc.cm) |

Équivalence d'entrée demandée : CM2 côté francophone, Class 6 côté anglophone.

### Mathématiques : offres par classe (anglophone, source officielle)

Source : MINESEC, Inspection de pédagogie chargée des sciences, « National Harmonised Progression Sheets – Mathematics », année 2024-2025 (document officiel, copie trouvée sur un site tiers).

| Classe | Matières | Thèmes listés |
|---|---|---|
| Form 1 | Mathematics | 20 |
| Form 2 | Mathematics | 19 |
| Form 3 | Mathematics | 12 |
| Form 4 | Mathematics ; Additional Mathematics | 12 ; 10 |
| Form 5 | Mathematics ; Additional Mathematics | 8 ; 11 |
| Lower Sixth | Pure Mathematics ; Further Mathematics | 17 ; 11 |
| Upper Sixth | Pure Maths with Statistics ; Pure Maths with Mechanics ; Further Mathematics | 16 ; 19 ; 21 |

Environ 175 thèmes de la Form 1 à l'Upper Sixth. La fiche contient des incohérences internes (en-têtes qui annoncent un autre nombre de thèmes que la liste, thème 12 absent en Form 4).

### Ce qui n'a pas pu être vérifié

- **Programmes officiels de maths francophones (6e → Tle, par série)** : le lien de téléchargement MINESEC renvoie « File does not exist », et le gestionnaire de fichiers MINESEC n'affiche ses dossiers qu'après connexion.
- **Curriculum MINEDUB francophone du primaire (CM1/CM2)** : introuvable en ligne ; seul le curriculum anglophone (2018) a été trouvé, et sans le détail du Level III en maths.
- **Syllabus GCE** (570 Mathematics, 575 Additional Mathematics, 775 Further Mathematics, Pure Maths A Level) : seulement sur des sites tiers, aucun site officiel du GCE Board trouvé.
- **Liste complète des séries techniques** et quelles séries ont des maths à l'examen, avec quel coefficient.

Ces documents se trouvent en établissement ou auprès des inspections. Sans eux, le contenu ne peut pas prétendre suivre le programme officiel.

## 2. Le modèle de données couvre-t-il ces niveaux ?

Ce qui tient déjà : `Curriculum` (code, langue, pays) → `AcademicLevel` (code, ordre) → `Chapter` (niveau + matière) ; `Subject` générique ; élèves et classes rattachés à un niveau par identifiant. Ajouter des niveaux CM2 → Tle et Class 6 → Upper Sixth ne casse rien.

Écarts, tous corrigeables par migration additive (colonnes nullables, nouvelles tables, aucune suppression) :

| # | Écart | Correction proposée |
|---|---|---|
| G1 | Aucune notion de série ou de filière (C, D, A4, S1, Additional Maths…). Un chapitre ne peut pas viser « 1ère C et E mais pas D ». | Table `tracks` (série / stream / option, par curriculum), table `level_tracks` (séries ouvertes par niveau), table `chapter_tracks` (vide = tronc commun). `track_id` nullable sur `students` et `classes`. RLS et index comme le reste. |
| G2 | Le niveau ne porte ni cycle ni examen (CEP, FSLC, BEPC, O Level, Probatoire, Bac, A Level). | Colonnes `cycle` et `exam_code` sur `academic_levels`. |
| G3 | `Subject.name` en français seulement ; l'anglophone a 5 matières de maths distinctes. | Matières `MATH`, `ADD_MATH`, `PURE_MATH`, `PURE_MATH_STAT`, `PURE_MATH_MECH`, `FURTHER_MATH` ; noms fr/en. |
| G4 | **Bug latent** : l'inscription cherche le niveau par `code` sans le curriculum (`apps/web/src/server/auth/service.ts`). Avec deux curricula, le résultat devient ambigu. | Inscription par identifiant de niveau + série, validé côté serveur. |
| G5 | Le contenu pédagogique est du code TypeScript (`packages/pedagogy/src/chapters/eq2*.ts`), pas des données éditables depuis l'admin. Intenable à plusieurs centaines de chapitres. | Format « paquet de chapitre » en données (JSON validé par Zod), importeur vers la base, versionnement, statut de relecture. Les générateurs d'exercices restent du code, réutilisés par type de compétence. |
| G6 | Interface entièrement en français. | i18n fr/en de l'interface, langue tirée du curriculum de l'élève. |
| G7 | Le moteur de validation couvre l'algèbre. Géométrie, constructions, statistiques, matrices, vecteurs, mécanique demandent d'autres types de réponse. | Nouveaux types de réponse ajoutés au fil des chapitres pilotes. |

## 3. Plan révisé

| Lot | Contenu | Critère « terminé » |
|---|---|---|
| 1–3 | Livrés (fondations, chapitre pilote, jeu). | — |
| **4 Socle multi-programmes** (nouveau) | Migration G1–G4, référentiel complet des niveaux et séries des deux sous-systèmes en seed, format de chapitre en données + importeur (G5), éditeur de contenu admin avec circuit Brouillon → En relecture → Publié, i18n fr/en (G6). | Tests RLS et anti-IDOR sur les nouvelles tables ; chapitre Éq. 2nd degré migré au nouveau format sans régression (215 tests verts) ; inscription francophone et anglophone de bout en bout. |
| **5 Comptes** (ancien lot 4) | Espaces parent (liaison), enseignant (classes avec série), admin. | Tests de permissions par rôle. |
| **6 Commercial** (ancien lot 5) | Inchangé. | |
| **7 Finalisation** (ancien lot 6) | Inchangé. | |
| **Chantier contenu** (en parallèle dès la fin du lot 4) | Voir méthode ci-dessous. | Chapitre publié = relu et validé par un enseignant. |

## 4. Méthode de production et de vérification du contenu

Volume estimé pour les maths seules : environ 175 thèmes côté anglophone (Form 1 → Upper Sixth) d'après la fiche officielle, un ordre de grandeur comparable côté francophone sur 6e → Tle avec les séries, plus le CM2 et la Class 6. Soit plusieurs centaines de chapitres. Toutes les matières multiplieraient ce volume et demanderaient des réponses non corrigeables automatiquement (rédaction, langues).

1. **Référentiel d'abord.** À partir des PDF officiels, saisie de la liste complète des chapitres et compétences par classe et série, chaque ligne citant sa source (document, page). C'est peu de volume et cela donne la carte de couverture réelle. Un chapitre non prêt n'est pas affiché comme jouable.
2. **Brouillon par chapitre.** Je rédige leçon, exemples, erreurs typiques et **générateurs paramétrés** ; aucune réponse écrite à la main : chaque exercice généré est résolu par le moteur, et la validation refuse un exercice dont le moteur ne retrouve pas la réponse.
3. **Contrôles automatiques** à l'import : schéma Zod, propriété testée sur plusieurs centaines de tirages par générateur, conformité au référentiel, présence des deux langues quand le curriculum l'exige.
4. **Relecture humaine obligatoire.** Un enseignant qualifié par sous-système valide chaque chapitre (conformité au programme, notations, style d'examen, contexte camerounais) avant publication. L'éditeur admin trace qui a validé quoi. Je ne peux pas remplacer cette étape.
5. **Ordre de production.** Pilote vertical d'abord (un chapitre CM2, 3e, Tle C ; Class 6, Form 5, Upper Sixth) pour éprouver la méthode et les nouveaux types de réponse, puis les classes d'examen (CM2/Class 6, 3e, 1ère, Tle, Form 5, Upper Sixth), puis le reste.

## 5. Dépendances externes

- PDF officiels : programmes MINESEC de maths par classe et série, curriculum MINEDUB francophone du primaire, syllabus GCE.
- Un ou deux enseignants relecteurs (un par sous-système).
- Décision de Maek : maths seulement ou toutes les matières.

## Sources consultées

- Gouvernement de l'Alberta, IQAS Education Guide – Cameroon : https://www.alberta.ca/index%2Ephp/iqas-education-guide-cameroon
- Cameroon Tribune, 25 mars 2022 (série E) : https://www.cameroon-tribune.cm/article.html/46955/fr.html/details_2
- Présidence de la République, décret de 2019 sur le GCE Board : prc.cm
- MINEDUB, Cameroon Primary School Curriculum, English Subsystem (2018), copie readkong
- MINESEC, National Harmonised Progression Sheets – Mathematics 2024-2025 : https://cameroongcerevision.com/wp-content/uploads/2024/09/MATHEMATICS-National_Harmonised_progression_Sheet__2024-2025-ok.pdf
