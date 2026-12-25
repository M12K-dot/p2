/** Physique et chimie : enseignement technique, BTS et concours (classes fermées à l'inscription) : chaque leçon et les types de jeux qui la font pratiquer. Format lu par programmes.ts ; sources dans docs/03-physique-chimie.md. */
export const PROGRAMMES_TECH = `
@ CM-TECH CAP PHYSICS -
# 3e année technique : l'énergie
005 p-relativite = Caractère relatif du mouvement
006 p-mouvement-types,p-graphe-mouvement,p-mrua = Étude de quelques mouvements
007 p-equilibre-3,p-moment,p-levier = Statique des solides
008 p-pression-liquide,p-archimede,p-manometre = Statique des liquides et des gaz
009 e-champ,e-boussole,e-solenoide = Champ électrique et champ magnétique
# 4e année technique : l'énergie
017 e-generateur,e-piles-association = Étude d'un dipôle générateur
018 e-diode,e-transistor,e-couleurs = Quelques composants électroniques usuels
019 e-kirchhoff,e-lois-intensite,e-lois-tension = Loi de réseaux
020 e-alternatif,e-efficace,e-puissance-ac = Le courant alternatif
021 p-newton2,p-bilan-forces,p-newton-calcul = Dynamique
022 p-energie-mecanique,p-energie-potentielle,p-energie-cinetique = Énergie mécanique
# Physique : énergie
REC.TE.PHY.ENERGIE p-travail,p-puissance,p-rendement,e-energie,e-facture = Énergie, puissance, travail, rendement et facture
# Physique : mécanique
REC.TE.PHY.MECA p-vitesse,p-poids,p-pression,p-moment,p-levier = Vitesse, force, poids, pression, moment, levier
@ CM-TECH CAP CHEMISTRY -
# 3e année technique : la matière
001 c-reseau-ionique,c-sel-cuisine,c-formule-ionique = Le chlorure de sodium
002 c-tests-cations,c-tests-anions,c-flamme = Test d'identification des ions
003 c-force-acide,c-ph-calcul,c-neutralisation = Acides forts et bases fortes
004 c-oxydant,c-demi,c-redox = Oxydoréduction
# 3e année technique : chimie et environnement
010 c-importance,c-pictogrammes,c-securite = Les produits chimiques
011 c-engrais = Les engrais
012 c-pollution,c-eau-qualites = Inconvénients des produits chimiques : la pollution
013 c-eau-traitement,c-eau-qualites,c-gestes = Lutte contre la pollution des eaux
# 4e année technique : la matière
014 c-alcanes,c-isomeres,c-combustion = Les alcanes
015 c-alcenes,c-formules-brutes = Les alcènes et les alcynes
016 c-haut-fourneau,c-minerais,c-extraction-methode = La métallurgie
# 4e année technique : chimie et environnement
023 c-petrole,c-craquage = Les pétroles
024 c-polymeres,c-plastiques-tests,c-plastiques-usages = Les matières plastiques
# Physique-chimie : chimie de base
REC.TE.PHY.CHIMIE c-melanges,c-compter-atomes,c-types-reaction,c-ph,c-corrosion = Corps purs, réactions, acides et bases, métaux
@ CM-TECH BT CHEMISTRY -
# Chimie du BT
REC.CX.CHI.BT_CHIMIE c-engrais,c-voie-seche,c-familles-orga,c-masse-molaire,c-mole = Engrais NPK, aluminothermie, alcools et acides carboxyliques
@ CM-BTS BTS_1 PHYSICS -
# Agriculture et élevage : physique générale
001 p-dimensions,z-grandeurs,z-methode = Introduction à la physique classique
002 m-photoelectrique,o-spectres,m-photon = Interaction rayonnement-matière-rayonnement
003 p-newton2,p-equilibre-3,p-fluides,p-archimede = Mécanique du point, du solide et des fluides
004 e-ohm,e-champ,e-laplace,e-lenz = Électricité et électromagnétisme
# Agriculture et élevage : biophysique
005 t-principe1,t-calorimetrie,c-exo-endo = Thermodynamique physique et chimique
006 c-ph-mesure,c-couples,c-tampon = Propriétés acido-basiques des solutions
007 b-membrane,t-diffusion = Transports transmembranaires
008 m-compton,m-photoelectrique,w-inverse-carre = Interactions des rayonnements avec la matière
009 m-rayonnements,m-rayons-x,m-desintegration = Rayonnements : production et propriétés
010 m-dose,m-radioprotection = Effets biologiques des rayonnements ionisants
011 w-son,w-celerite,w-son-types = Ondes sonores
012 o-lentille,o-refraction,o-instruments = Éléments d'optique
# Conseil et entrepreneuriat agropastoral
013 e-coulomb,e-champ,e-electrisation = Électrostatique
014 p-pression-liquide,p-archimede,p-fluides,p-presse = Mécanique des fluides (agropastoral)
# Électrotechnique, énergie renouvelable, instrumentation : physique I
015 p-mrua,p-graphe-mouvement,p-circulaire,p-projectile = Cinématique
016 p-newton2,p-newton-calcul,p-bilan-forces = Action des forces sur un point matériel
017 p-gravitation,p-champ-gravite,p-kepler = La gravitation
018 p-travail,p-puissance,p-energie-mecanique,p-qdm = Travail, puissance, énergie et quantité de mouvement
019 p-moment,p-couple,p-equilibre-3,p-stabilite = Action des forces sur un corps solide
020 p-pression-liquide,p-archimede,p-fluides = Mécanique des fluides
# Électrotechnique et énergie renouvelable : physique II
021 p-oscillateur,p-pendule = Cinématique des corps oscillants
022 p-oscillateur-energie,p-resonance,p-pendule-lab = Dynamique des corps oscillants
023 w-onde,w-celerite,w-phase,w-stationnaire = Ondes
@ CM-BTS BTS_1 CHEMISTRY -
# Agriculture et élevage : chimie minérale
001 c-couches,c-tableau-place,c-mole = Notions fondamentales de chimie minérale
002 c-liaisons,c-polarite,c-vsepr,c-nommer-ions = Électronégativité, liaisons, géométrie, nomenclature
003 c-alcalins,c-familles-tableau = Éléments du bloc s
004 c-halogenes,c-groupe4,c-soufre,c-azote = Éléments du bloc p
005 c-transition,c-spdf = Éléments de transition
# Agriculture et élevage : chimie organique
006 c-lewis,c-nommer-chaine,c-isomeres = Notions fondamentales de chimie organique
007 c-liaisons,c-alliages,c-metaux = Réseaux métalliques
008 c-reseau-ionique,c-formule-ionique = Réseaux ioniques
009 c-cristaux,c-forces-inter = Réseaux moléculaires
010 c-familles-orga,c-tests-orga = Principales fonctions de la chimie organique
011 c-alcanes,c-alcenes,c-formules-brutes,c-aromatiques = Alcanes, cycloalcanes, alcènes, alcynes, aromatiques
012 c-halogenes-orga,c-nucleophile = Dérivés halogénés
013 c-alcools,c-amines,c-familles-orga,c-classes-alcools = Alcools, thiols, éthers, amines, organométalliques
# Aquaculture : chimie marine
014 c-eau-mer,c-concentration = Propriétés de l'eau de mer
015 c-solubilite,c-partage,c-co-co2 = Interfaces air/mer et eau/sédiment
016 c-oxydant,c-classification,c-nernst = Oxydoréduction et potentiel redox
017 c-cycles = Cycles du carbone, de l'azote et du silicium
018 c-ksp,c-precipites,c-pollution = Métaux et matière organique dans les estuaires
# Conseil et entrepreneuriat agropastoral
019 c-tableau-place,c-sol-ph,c-engrais,c-nommer-ions = Chimie minérale
020 c-familles-orga,c-alcanes,c-isomeres = Chimie organique (agropastoral)
# Électrotechnique, énergie renouvelable, instrumentation : chimie
021 m-desintegration,m-fission,m-fission-fusion = Réactions nucléaires
022 c-melanges,c-separation = Corps purs et mélanges
023 c-equilibrer,c-stoechio,c-types-reaction = Réactions chimiques
024 c-courbe-vitesse,c-facteurs-vitesse,c-vitesse-moyenne = Vitesse de réaction
025 c-couples,c-dosage,c-redox = Solutions aqueuses : acide/base et oxydoréduction
026 c-familles-orga,c-alcanes,c-reactions-orga = Chimie organique
# Restauration : solutions aqueuses
027 c-solutions-vocab,c-concentration,c-eau-qualites = L'eau et les solutions aqueuses
028 c-couples,c-ph-mesure,c-neutralisation = Réactions acido-basiques
029 c-demi,c-redox,c-oxydant = Réactions d'oxydoréduction
# Restauration : chimie organique
030 c-stereo,c-vsepr = Représentation spatiale des molécules
031 c-reactions-orga,c-synthese-route,c-familles-orga = Modification de chaîne et de groupe caractéristique
032 c-reactions-orga,c-mecanismes = Grandes catégories de réactions
033 c-oxydation-alcools,c-classes-alcools,c-carbonyles = Oxydation des alcools, aldéhydes, cétones et thiols
034 c-esters,c-esterification,c-saponification = Acides carboxyliques et dérivés
035 c-forces-inter,c-polarite = Liaison hydrogène
036 c-nucleophile,c-mecanismes = Nucléophilie
# Sciences infirmières : chimie générale
037 c-melanges,c-purete = Mélange et corps pur
038 c-separation,c-distillation,c-chromato = Principaux procédés d'analyse immédiate
039 c-elements-composes = Corps simple et corps composé
040 c-couches,c-ions,c-modeles = Atomes, molécules et ions
041 c-symboles,c-valence,c-compter-atomes = Notation chimique : symbole, valence, formule
042 c-equilibrer,c-conservation,c-acide-base = Lois des combinaisons, équations, acides, bases, sels
043 c-ph,c-nommer-ions,c-no,c-catalyse = pH, nomenclature, oxydoréduction et catalyse
@ CM-BTS BTS_2 PHYSICS -
# Électrotechnique et énergie renouvelable : thermodynamique
001 t-echelles,t-dilatation = Température et dilatation thermique
002 t-calorimetrie,t-principe1 = Chaleur et premier principe
003 t-gaz-parfait,t-transformations,t-boyle = Transformations des gaz parfaits
004 t-cinetique,t-vitesses-moleculaires = Théorie cinétique de la chaleur
005 t-machine = Cycles et second principe
006 t-changements,t-latente,t-courbe = Changement d'état
007 t-transferts,t-conductivite = Propagation de la chaleur
# Électrotechnique et énergie renouvelable : électrodynamique
008 e-champ,e-charge,e-vitesse-derive = Courants et champs
009 e-solenoide,e-main-droite,e-biot-spire = Production des champs magnétiques
010 e-lenz,e-induction,e-flux = Phénomène d'induction
011 e-alternatif,e-efficace,e-rlc = Courant alternatif
012 w-spectre-em,w-em-usages,w-em-sources,w-celerite = Ondes électromagnétiques
@ CM-CONCOURS CONCOURS_BAC PHYSICS -
# Mécanique
CONC-SCI.PHY.DIMENSIONS p-homogeneite,p-dimensions,z-base-derivees = Analyse dimensionnelle et homogénéité des résultats
CONC-SCI.PHY.CINEMATIQUE p-mrua,p-distance-aire,p-projectile-portee,p-projectile = Mouvements rectilignes et paraboliques, portée et flèche
CONC-SCI.PHY.ENERGIE p-energie-cinetique,p-energie-mecanique,p-plan-incline,p-travail = Énergie cinétique, énergie mécanique, plan incliné
CONC-SCI.PHY.OSC_GRAV p-pendule,p-oscillateur-energie,p-gravitation,p-kepler,p-liberation = Oscillateurs mécaniques, gravitation et satellites
# Électricité et magnétisme
CONC-SCI.PHY.ELEC e-rc,e-lc,e-rlc,e-champ-calcul,e-lenz = Circuits RC, RL, LC, RLC ; champs et induction
# Physique moderne et ondes
CONC-SCI.PHY.RADIO m-rayons-x,m-desintegration,m-demi-vie,m-activite,m-liaison,b-imagerie = Radioactivité, énergie de liaison et rayons X
CONC-SCI.PHY.PHOTON w-celerite,m-photon,m-photoelectrique,m-niveaux = Ondes, photon, effet photoélectrique, niveaux d'énergie
CONC-SCI.PHY.OPTIQUE o-lentille,o-refraction,o-vergence,o-oeil,o-defauts = Optique géométrique et œil
CONC-SCI.PHY.FLUIDES p-pression-liquide,p-archimede,p-fluides,t-calorimetrie,t-latente = Fluides et chaleur
# Physique : cinématique
REC.CG.PHY.CINEMATIQUE p-vitesse,p-graphe-mouvement,p-mrua,p-chute,p-distance-aire = Vitesse, accélération, MRU, MRUA, chute libre
# Physique : dynamique
REC.CG.PHY.DYNAMIQUE p-newton-calcul,p-poids,p-travail,p-energie-cinetique,p-puissance = Lois de Newton, poids, travail, énergie et puissance
# Physique : électricité
REC.CG.PHY.ELECTRICITE e-ohm,e-association,e-energie,e-kirchhoff,e-efficace = Loi d'Ohm, résistances, Kirchhoff, courant alternatif
@ CM-CONCOURS CONCOURS_BAC CHEMISTRY -
# Chimie générale
CONC-SCI.CHI.STOECHIO c-limitant,c-rendement,c-concentration,c-dilution,c-composition = Quantité de matière, rendement, concentrations, dilution
CONC-SCI.CHI.ATOMISTIQUE c-spdf,c-orbitales,c-tableau-place,c-tendances = Atomistique et classification périodique
CONC-SCI.CHI.REDOX c-no,c-redox,c-demi = Nombres d'oxydation et équilibrage redox
# Solutions aqueuses
CONC-SCI.CHI.PH c-ph-calcul,c-force-acide,c-pka,c-hydrolyse = pH des acides et bases forts et faibles
CONC-SCI.CHI.TAMPONS_DOSAGES c-tampon,c-courbe-dosage,c-dosage = Solutions tampons, dosages et demi-équivalence
# Chimie organique
CONC-SCI.CHI.ORGA c-isomeres,c-stereo,c-familles-orga,c-esterification,c-acides-amines = Isomérie, fonctions, estérification, acides α-aminés
# Chimie agricole
REC.CS.CHI.AGRI c-engrais,c-ph,c-sol-ph = pH du sol, chaulage et engrais minéraux
# Chimie : atome et classification
REC.CX.CHI.ATOMES m-noyau,c-couches,c-tableau-place,c-liaisons = Structure de l'atome, classification, liaisons
# Chimie : solutions
REC.CX.CHI.SOLUTIONS c-concentration,c-dissolution,c-dilution,c-ph-calcul = Concentration molaire, dilution d'une solution, pH
`;
