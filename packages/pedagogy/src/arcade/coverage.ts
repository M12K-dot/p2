/**
 * Couverture des programmes de maths : chaque leçon (item des programmes
 * Prépa CM, contenu/programmes/prepa-cm/syllabus) et les jeux qui la font
 * pratiquer. tests/coverage.test.ts vérifie que chaque leçon a un jeu dans au
 * moins une des classes du programme, visible par ses séries.
 *
 * Rattachement des programmes aux classes : le même que
 * packages/db/prisma/referentiel/programmes-prepa-cm.ts.
 */
export type ProgrammeScope = { level: string; tracks?: readonly string[] };
const A = ["A1", "A2", "A3", "A4", "A5", "ABI"];

export const MATH_PROGRAMMES: Record<string, readonly ProgrammeScope[]> = {
  "cep-math": [{ level: "CM2" }],
  "bepc-math-3e": [{ level: "QUATRIEME" }, { level: "TROISIEME" }],
  "seconde-math": [{ level: "SECONDE" }],
  "premiere-math": [{ level: "PREMIERE", tracks: ["C", "D"] }],
  "premiere-math-espace": [{ level: "PREMIERE", tracks: ["C", "E"] }],
  "bac-math-a-1ere-tle": [{ level: "PREMIERE", tracks: A }, { level: "TERMINALE", tracks: A }],
  "bac-math-cde-tle": [{ level: "TERMINALE", tracks: ["C", "D", "E", "TI"] }],
  "form3-4-mathematics": [{ level: "FORM_3" }, { level: "FORM_4" }],
  "gce-o-mathematics": [{ level: "FORM_5" }],
  "gce-o-additional-mathematics": [{ level: "FORM_5" }],
  "lower6-mathematics": [{ level: "LOWER_SIXTH" }],
  "gce-a-mathematics": [{ level: "LOWER_SIXTH" }, { level: "UPPER_SIXTH" }],
  "gce-a-pg-logic": [{ level: "LOWER_SIXTH" }, { level: "UPPER_SIXTH" }],
  "gce-a-pg-mathematics": [{ level: "LOWER_SIXTH" }, { level: "UPPER_SIXTH" }],
  "gce-a-further-maths": [{ level: "UPPER_SIXTH" }],
  "tech-bt-math": [{ level: "PREMIERE_TECH" }, { level: "TERMINALE_TECH" }, { level: "BT" }],
  "recon-bt-math": [{ level: "BT" }],
  "recon-tech-commun-math": [{ level: "CAP" }, { level: "PREMIERE_TECH" }, { level: "TERMINALE_TECH" }, { level: "BT" }],
  "concours-admin-enieg-calcul": [{ level: "CONCOURS_BEPC" }],
  "concours-sci-math": [{ level: "CONCOURS_BAC" }],
  "recon-concours-admin-math": [{ level: "CONCOURS_BAC" }],
  "recon-douanes-tresor-math": [{ level: "CONCOURS_BAC" }],
  "recon-enieg-math": [{ level: "CONCOURS_BAC" }],
  "recon-ide-math": [{ level: "CONCOURS_BAC" }],
};

/** Code de la leçon → types de question qui la font pratiquer (au moins un doit être joué dans la classe). */
export const LESSON_GAMES: Record<string, readonly string[]> = {
  // ── CEP (CM2) ──
  "CEP.MATH.NUM.1": ["numeration"], "CEP.MATH.NUM.2": ["decimaux-ranger", "estimation"], "CEP.MATH.NUM.3": ["operations", "decimaux-calcul", "calcul-mental"],
  "CEP.MATH.FRA.1": ["fraction-figure", "fraction-egales"], "CEP.MATH.FRA.2": ["fraction-ranger", "fraction-quantite"],
  "CEP.MATH.MES.1": ["conversion"], "CEP.MATH.MES.2": ["duree"], "CEP.MATH.GEO.1": ["figures-planes"], "CEP.MATH.GEO.2": ["perimetre-aire"],
  "CEP.MATH.PB.1": ["commerce"], "CEP.MATH.PB.2": ["partage", "pourcentage"],
  // ── BEPC (4e, 3e) ──
  "BEPC-MATH.NC.1": ["relatifs", "fraction-calcul"], "BEPC-MATH.NC.2": ["premiers", "pgcd-ppcm"], "BEPC-MATH.NC.3": ["puissances", "notation-scientifique", "radicaux"],
  "BEPC-MATH.NC.4": ["estimation"], "BEPC-MATH.NC.5": ["reels-ranger", "intervalles"], "BEPC-MATH.NC.6": ["pourcentage", "evolutions"],
  "BEPC-MATH.CL.1": ["developper", "reduire"], "BEPC-MATH.CL.2": ["developper", "factoriser"], "BEPC-MATH.CL.3": ["factoriser", "expression"], "BEPC-MATH.CL.4": ["fraction-rationnelle"],
  "BEPC-MATH.EQ.1": ["equation-1", "equation-produit"], "BEPC-MATH.EQ.2": ["inequation", "manip-inequation"], "BEPC-MATH.EQ.3": ["systeme"], "BEPC-MATH.EQ.4": ["systeme-marche"],
  "BEPC-MATH.FA.1": ["affine-image", "tri-fonctions"], "BEPC-MATH.FA.2": ["affine-image", "manip-droite"], "BEPC-MATH.FA.3": ["droite-lecture", "manip-droite"],
  "BEPC-MATH.ST.1": ["frequences"], "BEPC-MATH.ST.2": ["stats"], "BEPC-MATH.ST.3": ["diagramme", "manip-diagramme"],
  "BEPC-MATH.GP.1": ["pythagore"], "BEPC-MATH.GP.2": ["thales"], "BEPC-MATH.GP.3": ["trigo-rapport"], "BEPC-MATH.GP.4": ["droites-remarquables"], "BEPC-MATH.GP.5": ["angle-cercle"],
  "BEPC-MATH.GP.6": ["vecteur-point", "distance-milieu", "droite-lecture"], "BEPC-MATH.GP.7": ["homothetie"],
  "BEPC-MATH.ES.1": ["positions-espace"], "BEPC-MATH.ES.2": ["volume"], "BEPC-MATH.ES.3": ["reduction"],
  // ── Form 3-4 ──
  "F34.MATH.NUM.1": ["puissances", "notation-scientifique"], "F34.MATH.NUM.2": ["bases"], "F34.MATH.SET.1": ["ensembles"],
  "F34.MATH.ALG.1": ["equation-1", "inequation", "formule"], "F34.MATH.ALG.2": ["variation"], "F34.MATH.GEO.1": ["pythagore", "trigo-rapport"],
  "F34.MATH.GEO.2": ["perimetre-aire"], "F34.MATH.STA.1": ["stats", "diagramme", "proba"],
  // ── GCE O Mathematics (Form 5) ──
  "GCE-O.MATH.NUM.1": ["pgcd-ppcm", "notation-scientifique", "puissances"], "GCE-O.MATH.NUM.2": ["bases"], "GCE-O.MATH.NUM.3": ["variation", "proportion"],
  "GCE-O.MATH.NUM.4": ["interets", "evolutions", "commerce"], "GCE-O.MATH.NUM.5": ["logarithmes"], "GCE-O.MATH.SETS.1": ["ensembles"],
  "GCE-O.MATH.ALG.1": ["factoriser", "formule"], "GCE-O.MATH.ALG.2": ["systeme", "systeme-marche"], "GCE-O.MATH.ALG.3": ["equation-produit", "inequation", "suite-terme"],
  "GCE-O.MATH.GEO.1": ["pythagore", "angle-cercle", "trigo-rapport", "relevements"], "GCE-O.MATH.GEO.2": ["arc-secteur", "perimetre-aire"], "GCE-O.MATH.GEO.3": ["volume"],
  "GCE-O.MATH.MV.1": ["matrice-produit", "vecteur-point", "transformations"], "GCE-O.MATH.STAT.1": ["stats", "frequences", "proba"],
  // ── GCE O Additional Mathematics (Form 5) ──
  "GCE-O.AMATH.ALG.1": ["reste-polynome"], "GCE-O.AMATH.ALG.2": ["somme-produit", "signe-trinome"], "GCE-O.AMATH.ALG.3": ["denombrement"],
  "GCE-O.AMATH.TRG.1": ["valeurs-trigo", "equation-trigo"], "GCE-O.AMATH.GEO.1": ["droite-lecture", "distance-milieu", "manip-parallele"],
  "GCE-O.AMATH.CAL.1": ["derivee-poly", "extremum"], "GCE-O.AMATH.MEC.1": ["cinematique"],
  // ── Lower Sixth ──
  "L6.MATH.CAL.1": ["derivee-composee", "derivee-poly"], "L6.MATH.CAL.2": ["logarithmes", "ln-exp-equation"], "L6.MATH.TRI.1": ["radians", "equation-trigo", "valeurs-trigo"],
  // ── GCE A Mathematics ──
  "GCE-A.MATH.PURE.1": ["suite-somme", "binome-newton", "methodes-numeriques"], "GCE-A.MATH.PURE.2": ["logarithmes", "ln-exp-equation"], "GCE-A.MATH.PURE.3": ["primitive", "integrale"],
  "GCE-A.MATH.PURE.4": ["equa-diff"], "GCE-A.MATH.PURE.5": ["complexe-point", "module-argument"], "GCE-A.MATH.PURE.6": ["vecteurs-3d", "plans-3d"],
  "GCE-A.MATH.PURE.7": ["matrice-produit", "transformations"], "GCE-A.MATH.MEC.1": ["plan-incline"], "GCE-A.MATH.MEC.2": ["projectile"], "GCE-A.MATH.MEC.3": ["quantite-mouvement", "travail-energie"],
  "GCE-A.MATH.STA.1": ["arbre-proba"], "GCE-A.MATH.STA.2": ["binomiale", "esperance"], "GCE-A.MATH.STA.3": ["loi-normale", "point-moyen"],
  "GCE-A.MATH.PG.5": ["logique"], "GCE-A.MATH.PG.1": ["extremum", "tangente"], "GCE-A.MATH.PG.2": ["poisson"], "GCE-A.MATH.PG.3": ["intervalle-confiance"], "GCE-A.MATH.PG.4": ["moments"],
  // ── GCE A Further Mathematics ──
  "GCE-A.FM.PUR.1": ["serie-somme"], "GCE-A.FM.PUR.2": ["coordonnees-polaires", "coniques"], "GCE-A.FM.MEC.1": ["mhs"],
  // ── Seconde ──
  "CL2.MATH.ALG.1": ["intervalles", "valeur-absolue"], "CL2.MATH.ALG.2": ["reste-polynome", "factoriser"], "CL2.MATH.ALG.3": ["signe-trinome", "somme-produit", "manip-parabole"],
  "CL2.MATH.ALG.4": ["systeme", "regionnement"], "CL2.MATH.ALG.5": ["stats", "ecart-type"], "CL2.MATH.FCT.1": ["parite", "affine-image"], "CL2.MATH.FCT.2": ["courbe-reference", "manip-parabole"],
  "CL2.MATH.GEO.1": ["vecteur-point", "colinearite", "distance-milieu"], "CL2.MATH.GEO.2": ["droite-lecture", "manip-droite", "manip-parallele"], "CL2.MATH.GEO.3": ["barycentre"],
  "CL2.MATH.GEO.4": ["cercle-trigo", "radians"], "CL2.MATH.GEO.5": ["homothetie", "transformations", "positions-espace"],
  // ── Première C, D (et E pour l'espace) ──
  "CL1.MATH.POLY": ["signe-trinome", "somme-produit"], "CL1.MATH.FONC_RAT": ["fonction-rationnelle"], "CL1.MATH.DERIV": ["derivee-poly", "tangente", "extremum"],
  "CL1.MATH.SUITES": ["suite-terme", "suite-nature", "suite-somme"], "CL1.MATH.DENOMBR": ["denombrement", "denombrement-outil"], "CL1.MATH.TRIGO_EQ": ["equation-trigo", "cercle-trigo"],
  "CL1.MATH.PROD_SCAL": ["scalaire"], "CL1.MATH.BARY": ["barycentre"], "CL1.MATH.ROTATIONS": ["transformations"], "CL1.MATH.ESPACE": ["positions-espace", "vecteurs-3d"],
  "CL1.MATH.ESPACE_SPHERE": ["sphere"],
  // ── Première et Terminale A ──
  "BAC-MATH-A.POURC.1": ["evolutions", "pourcentage"], "BAC-MATH-A.POURC.2": ["evolutions"], "BAC-MATH-A.SUI.1": ["suite-terme", "suite-somme"], "BAC-MATH-A.SUI.2": ["suite-terme", "suite-somme"],
  "BAC-MATH-A.SUI.3": ["interets"], "BAC-MATH-A.EQ.1": ["signe-trinome", "equation-1"], "BAC-MATH-A.EQ.2": ["systeme", "systeme-marche"], "BAC-MATH-A.FON.1": ["derivee-poly", "extremum"],
  "BAC-MATH-A.FON.2": ["tangente", "manip-tangente"], "BAC-MATH-A.FON.3": ["rentabilite"], "BAC-MATH-A.STA.1": ["stats", "frequences", "ecart-type"], "BAC-MATH-A.STA.2": ["point-moyen"],
  "BAC-MATH-A.DEN.1": ["denombrement", "denombrement-outil"], "BAC-MATH-A.DEN.2": ["proba"],
  // ── Terminale C, D, E, TI ──
  "BAC-MATH-CDE.LIM.1": ["limites"], "BAC-MATH-CDE.LIM.2": ["fonction-rationnelle"], "BAC-MATH-CDE.LIM.3": ["tvi"], "BAC-MATH-CDE.DER.1": ["derivee-composee", "tangente", "extremum"],
  "BAC-MATH-CDE.LN.1": ["ln-simplifier", "ln-exp-equation"], "BAC-MATH-CDE.LN.2": ["manip-ln", "limites"], "BAC-MATH-CDE.EXP.1": ["ln-exp-equation"], "BAC-MATH-CDE.EXP.2": ["derivee-composee", "limites"],
  "BAC-MATH-CDE.SUI.1": ["suite-limite", "suite-nature"], "BAC-MATH-CDE.SUI.2": ["suite-limite", "suite-terme"], "BAC-MATH-CDE.INT.1": ["primitive"], "BAC-MATH-CDE.INT.2": ["integrale"], "BAC-MATH-CDE.INT.3": ["integrale"],
  "BAC-MATH-CDE.CPX.1": ["complexe-point", "complexe-calcul"], "BAC-MATH-CDE.CPX.2": ["module-argument"], "BAC-MATH-CDE.CPX.3": ["racines-complexes"], "BAC-MATH-CDE.CPX.4": ["similitude", "complexe-point"],
  "BAC-MATH-CDE.PRO.1": ["arbre-proba"], "BAC-MATH-CDE.PRO.2": ["esperance"], "BAC-MATH-CDE.PRO.3": ["binomiale"], "BAC-MATH-CDE.EQD.1": ["equa-diff"], "BAC-MATH-CDE.EQD.2": ["equa-diff"],
  "BAC-MATH-CDE.GEO.1": ["similitude"], "BAC-MATH-CDE.GEO.2": ["coniques"], "BAC-MATH-CDE.GEO.3": ["vecteurs-3d", "plans-3d"], "BAC-MATH-CDE.ARI.1": ["congruences", "bezout"],
  "BAC-MATH-CDE.STA.1": ["point-moyen"], "BAC-MATH-CDE.ESV.1": ["noyau-image"], "BAC-MATH-CDE.GRA.1": ["graphes"],
  // ── Technique ──
  "TECH.BT.MAYER": ["point-moyen"], "TECH.BT.POLYNOMES": ["reste-polynome"], "TECH.BT.COMPLEXES": ["complexe-calcul", "module-argument"], "REC.CX.MATH.CONIQUES": ["coniques"],
  "REC.TE.MATH.AFFINE": ["affine-image", "droite-lecture"], "REC.TE.MATH.AJUST": ["point-moyen"], "REC.TE.MATH.CALC_NUM": ["fraction-calcul", "pourcentage", "proportion", "conversion"],
  "REC.TE.MATH.EMPRUNT": ["emprunt"], "REC.TE.MATH.FONCTION": ["derivee-poly", "extremum", "tangente"], "REC.TE.MATH.INTERETS": ["interets"], "REC.TE.MATH.STATS": ["stats", "ecart-type"],
  "REC.TE.MATH.TRIGO_RECT": ["trigo-rapport", "pythagore"],
  // ── Concours ──
  "CONCOURS-ADMIN.CALCUL.NUMERIQUE": ["fraction-calcul", "puissances", "radicaux"], "CONCOURS-ADMIN.CALCUL.EQUATIONS": ["equation-1", "systeme", "systeme-marche"],
  "CONCOURS-ADMIN.CALCUL.GEOMETRIE": ["pythagore", "thales", "distance-milieu"], "CONCOURS-ADMIN.CALCUL.AIRES_VOLUMES": ["perimetre-aire", "volume", "conversion"], "CONCOURS-ADMIN.CALCUL.STATS": ["stats"],
  "CONC-SCI.MATH.LIMITES": ["limites"], "CONC-SCI.MATH.DERIVEES": ["derivee-composee", "extremum"], "CONC-SCI.MATH.INTEGRALES": ["primitive", "integrale"], "CONC-SCI.MATH.SUITES": ["suite-somme", "suite-limite"],
  "CONC-SCI.MATH.EQDIFF": ["equa-diff"], "CONC-SCI.MATH.COMPLEXES": ["module-argument", "racines-complexes"], "CONC-SCI.MATH.GEOMETRIE": ["coniques", "similitude", "plans-3d"],
  "CONC-SCI.MATH.ARITH": ["congruences", "bezout"], "CONC-SCI.MATH.PROBA": ["arbre-proba", "binomiale"], "CONC-SCI.MATH.CALCUL": ["calcul-mental", "estimation", "puissances"],
  "REC.CG.MATH.POURCENTAGES": ["evolutions"], "REC.CG.MATH.FIN_SIMPLE": ["escompte"], "REC.CG.MATH.FIN_COMPOSE": ["emprunt", "interets"], "REC.CG.MATH.ANALYSE": ["limites", "derivee-poly", "primitive"],
  "REC.CG.MATH.MATRICES": ["matrice-produit"], "REC.CG.MATH.PROBA": ["proba", "arbre-proba"], "REC.CG.MATH.STATS": ["ecart-type", "point-moyen"], "REC.CG.MATH.SUITES": ["suite-terme", "suite-somme"],
  "REC.CX.MATH.DOUANE_CALCUL": ["douane"], "REC.CX.MATH.BAC_ENIEG": ["valeur-absolue", "ln-exp-equation"], "REC.CX.MATH.CALCUL_SANTE": ["doses-soins"],
};
