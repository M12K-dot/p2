/**
 * Notions de physique et de chimie des programmes repris de Prépa CM
 * (contenu/programmes/prepa-cm/syllabus) : classes où elles se travaillent et
 * types de jeux qui les font pratiquer. Le premier type est la notion principale.
 * tests/sciences-coverage.test.ts vérifie qu'il est joué dans la classe.
 */
export type PrepaItem = { code: string; subject: string; levels: readonly string[]; tracks?: readonly string[]; gens: readonly string[] };
export const PREPA_SCIENCES: readonly PrepaItem[] = [
  { code: "BAC-PC.CHI.2.ATOME", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["m-noyau", "c-isotopes", "c-ions", "c-couches"] }, // L'atome : noyau, isotopes, ions, configuration électronique
  { code: "BAC-PC.CHI.2.STRUCTURE", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-tableau-place", "c-liaisons", "c-lewis", "c-vsepr"] }, // Classification périodique, liaisons et géométrie
  { code: "BAC-PC.CHI.2.MOLE", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-mole", "c-masse-molaire", "c-volume-molaire", "c-concentration"] }, // Mole, masse molaire, volume molaire et concentration
  { code: "BAC-PC.CHI.2.SOLUTIONS", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-dissolution", "c-dilution", "c-tests-cations", "c-tests-anions"] }, // Solutions : dissolution, dilution, tests des ions
  { code: "BAC-PC.CHI.2.REACTION", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-equilibrer", "c-limitant", "c-stoechio"] }, // Réaction chimique : équation-bilan, bilan de matière
  { code: "BAC-PC.CHI.2.ORGA", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-analyse-elementaire", "c-empirique", "c-nommer-chaine"] }, // Introduction à la chimie organique, analyse élémentaire
  { code: "BAC-PC.CHI.1.HYDROCARBURES", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["c-alcanes", "c-alcenes", "c-aromatiques", "c-reactions-orga"] }, // Alcanes, alcènes, alcynes, composés aromatiques
  { code: "BAC-PC.CHI.1.ALCOOLS", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["c-classes-alcools", "c-oxydation-alcools", "c-carbonyles", "c-alcools"] }, // Alcools, aldéhydes et cétones, oxydation ménagée
  { code: "BAC-PC.CHI.1.REDOX", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["c-demi", "c-classification", "c-redox", "c-oxydant"] }, // Oxydoréduction : couples, demi-équations, équation-bilan
  { code: "BAC-PC.CHI.1.PILES", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["c-pile", "c-electrolyse", "c-faraday"] }, // Piles électrochimiques et électrolyse
  { code: "BAC-PC.CHI.1.DOSAGE_REDOX", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["c-dosage-redox", "c-redox"] }, // Dosages d'oxydoréduction
  { code: "BAC-PC.CHI.T.PH", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["c-ph-calcul", "c-force-acide", "c-couples", "c-pka"] }, // pH, acides et bases forts et faibles, Ka et pKa
  { code: "BAC-PC.CHI.T.DOSAGE", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["c-dosage", "c-indicateurs", "c-courbe-dosage"] }, // Dosages acido-basiques : équivalence, courbes de pH
  { code: "BAC-PC.CHI.T.TAMPONS", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["c-tampon", "c-predominance"] }, // Solutions tampons
  { code: "BAC-PC.CHI.T.CINETIQUE", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["c-vitesse-moyenne", "c-facteurs-vitesse", "c-demi-reaction", "c-catalyse"] }, // Cinétique chimique : vitesse, facteurs, catalyse
  { code: "BAC-PC.CHI.T.ESTERS", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["c-esterification", "c-saponification", "c-carbonyles", "c-esters"] }, // Acides carboxyliques, estérification, saponification
  { code: "BAC-PC.CHI.T.AMINES", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["c-amines", "c-acides-amines"] }, // Amines, acides α-aminés et peptides
  { code: "BAC-PC.PHY.2.MESURES", subject: "PHYSICS", levels: ["SECONDE"], gens: ["p-unites", "p-chiffres", "p-incertitude", "p-lecture"] }, // Mesures et incertitudes : unités SI, chiffres significatifs
  { code: "BAC-PC.PHY.2.MOUVEMENT", subject: "PHYSICS", levels: ["SECONDE"], gens: ["p-relativite", "p-mouvement-types", "p-vitesse", "p-poids", "p-equilibre-3"] }, // Mouvements et interactions mécaniques
  { code: "BAC-PC.PHY.2.LUMIERE", subject: "PHYSICS", levels: ["SECONDE"], gens: ["o-sources", "o-ombres", "o-reflexion", "o-refraction"] }, // Lumière : sources, ombres, réflexion et réfraction
  { code: "BAC-PC.PHY.2.ELECTRONIQUE", subject: "PHYSICS", levels: ["SECONDE"], gens: ["e-association", "e-diode", "e-transistor", "e-portes"] }, // Résistors, diodes, transistors bipolaires, portes logiques
  { code: "BAC-PC.PHY.1.ENERGIE", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["p-travail", "p-puissance", "p-energie-cinetique", "p-energie-potentielle", "p-energie-mecanique"] }, // Travail, puissance et énergie mécanique
  { code: "BAC-PC.PHY.1.QDM", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["p-qdm", "p-choc-vitesse", "p-chocs-types"] }, // Quantité de mouvement, conservation et chocs
  { code: "BAC-PC.PHY.1.CALORIMETRIE", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["t-calorimetrie", "t-melange", "t-latente", "t-courbe"] }, // Calorimétrie et changements d'état
  { code: "BAC-PC.PHY.1.CHAMP_ELEC", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["e-champ", "e-champ-calcul", "e-potentiel"] }, // Champ et potentiel électrostatiques
  { code: "BAC-PC.PHY.1.CHAMP_MAG", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["e-boussole", "e-solenoide", "e-laplace", "e-laplace-calcul"] }, // Champ magnétique ; force de Laplace
  { code: "BAC-PC.PHY.1.INDUCTION", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["e-induction", "e-lenz", "e-bobine"] }, // Induction électromagnétique et auto-induction
  { code: "BAC-PC.PHY.1.GENERATEURS", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["e-generateur", "e-recepteur"] }, // Générateurs et récepteurs ; point de fonctionnement
  { code: "BAC-PC.PHY.1.OPTIQUE", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D", "E"], gens: ["o-lentille", "o-vergence", "o-instruments", "o-spectres"] }, // Lentilles minces, instruments d'optique, spectres
  { code: "BAC-PC.PHY.T.NEWTON", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["p-inertie", "p-bilan-forces", "p-newton-calcul", "p-actions-reciproques"] }, // Lois de Newton
  { code: "BAC-PC.PHY.T.PESANTEUR", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["p-chute", "p-projectile", "p-projectile-portee"] }, // Mouvements dans le champ de pesanteur uniforme
  { code: "BAC-PC.PHY.T.PARTICULES", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["e-champ", "e-lorentz", "e-canon"] }, // Particule chargée dans un champ électrique ou magnétique
  { code: "BAC-PC.PHY.T.GRAVITATION", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["p-gravitation", "p-satellites", "p-kepler", "p-liberation"] }, // Gravitation universelle et mouvement des satellites
  { code: "BAC-PC.PHY.T.OSC_MECA", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["p-pendule", "p-oscillateur", "p-oscillateur-energie"] }, // Oscillateurs mécaniques : pendules, période, énergie
  { code: "BAC-PC.PHY.T.RC", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["e-condensateur", "e-rc"] }, // Condensateur et dipôle RC
  { code: "BAC-PC.PHY.T.LC", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["e-bobine", "e-lc"] }, // Dipôle RL, oscillations libres dans un circuit LC
  { code: "BAC-PC.PHY.T.RLC", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["e-efficace", "e-rlc", "e-rlc-resonance"] }, // Tension sinusoïdale, circuit RLC série, résonance
  { code: "BAC-PC.PHY.T.ONDES", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["w-celerite", "w-interference", "w-young", "w-reseau"] }, // Ondes progressives, interférences, lumière ondulatoire
  { code: "BAC-PC.PHY.T.PHOTON", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["m-photoelectrique", "m-photon", "m-niveaux"] }, // Effet photoélectrique, photon, niveaux d'énergie
  { code: "BAC-PC.PHY.T.NUCLEAIRE", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["m-rayonnements", "m-demi-vie", "m-desintegration", "m-fission"] }, // Radioactivité, décroissance, réactions nucléaires
  { code: "BAC-PC.PHY.T.CAPTEURS", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["e-capteurs", "e-transistor", "e-diviseur"] }, // Capteurs : CTN, LDR, transistor en commutation
  { code: "BAC-PC.PHY.T.DOPPLER", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["w-doppler"] }, // Effet Doppler
  { code: "BAC-PC.PHY.T.COMPTON", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["m-compton"] }, // Effet Compton
  { code: "BAC-PC.PHY.T.RADIOPROTECTION", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["C", "D", "E"], gens: ["m-dose", "m-radioprotection", "m-rayonnements", "b-imagerie"] }, // Radioprotection : doses, effets et protection
  { code: "BEPC-SCI.PCT.MAT.1", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-melanges", "c-separation", "c-distillation"] }, // Mélanges et corps purs ; séparer un mélange
  { code: "BEPC-SCI.PCT.MAT.2", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["t-etats", "t-changements", "p-masse-volumique"] }, // États de la matière, changements d'état, masse volumique
  { code: "BEPC-SCI.PCT.MAT.3", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-ions", "c-compter-atomes", "c-equilibrer"] }, // Atome, molécule, ion ; équation-bilan simple
  { code: "BEPC-SCI.PCT.MAT.4", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-air", "c-combustions-tri", "c-combustion", "c-co-co2"] }, // Composition de l'air ; combustions et leurs dangers
  { code: "BEPC-SCI.PCT.MAT.5", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-ph", "c-ph-mesure", "c-dilution"] }, // Solution acide, basique ou neutre : pH et dilution
  { code: "BEPC-SCI.PCT.MAT.6", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-metaux-usuels", "c-corrosion", "c-concentration"] }, // Métaux usuels, corrosion ; concentration massique
  { code: "BEPC-SCI.PCT.MAT.7", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-engrais", "c-pollution"] }, // Engrais minéraux et formule NPK
  { code: "BEPC-SCI.PCT.MAT.8", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["c-petrole", "c-plastiques-usages", "c-plastiques-tests"] }, // Pétrole, produits de distillation et plastiques
  { code: "BEPC-SCI.PCT.MEC.1", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["p-masse-poids", "p-poids"] }, // Masse et poids ; relation P = m × g
  { code: "BEPC-SCI.PCT.MEC.2", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["p-mouvement-types", "p-vitesse", "p-conversion"] }, // Décrire un mouvement ; vitesse moyenne
  { code: "BEPC-SCI.PCT.MEC.3", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["p-archimede", "p-flotte-coule"] }, // Poussée d'Archimède et flottaison
  { code: "BEPC-SCI.PCT.MEC.4", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["p-levier", "p-poulie", "p-machines"] }, // Machines simples : levier, poulie, palan
  { code: "BEPC-SCI.PCT.MEC.5", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["p-actions-reciproques", "p-forces-nature"] }, // Actions mécaniques réciproques
  { code: "BEPC-SCI.PCT.ELE.1", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["e-serie-derivation", "e-mesurer", "e-lois-intensite", "e-lois-tension"] }, // Circuits en série et en dérivation ; lois d'additivité
  { code: "BEPC-SCI.PCT.ELE.2", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["e-ohm", "e-caracteristique"] }, // Loi d'Ohm pour un conducteur ohmique
  { code: "BEPC-SCI.PCT.ELE.3", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["e-energie", "e-facture"] }, // Puissance et énergie électriques ; facture d'électricité
  { code: "BEPC-SCI.PCT.ELE.4", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["e-production", "e-alternatif"] }, // Production d'électricité et tension alternative
  { code: "BEPC-SCI.PCT.ELE.5", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["e-installation", "e-securite", "e-fusible"] }, // Installation électrique domestique et sécurité
  { code: "BEPC-SCI.PCT.ELE.6", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["e-poles", "e-aimants", "e-aimanter", "e-boussole"] }, // Aimants : pôles, aimantation, champ et boussole
  { code: "BEPC-SCI.PCT.OPT.1", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["o-ombres", "o-eclipse", "o-chambre-noire"] }, // Propagation rectiligne de la lumière, ombres et éclipses
  { code: "BEPC-SCI.PCT.TEC.1", subject: "PCT", levels: ["QUATRIEME", "TROISIEME"], gens: ["z-transmission", "z-engrenages", "z-poulie-courroie", "z-quatre-temps"] }, // Transmissions de mouvement et moteur à quatre temps
  { code: "CONC-SCI.CHI.STOECHIO", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-limitant", "c-rendement", "c-concentration", "c-dilution", "c-composition"] }, // Quantité de matière, rendement, concentrations, dilution
  { code: "CONC-SCI.CHI.ATOMISTIQUE", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-spdf", "c-orbitales", "c-tableau-place", "c-tendances"] }, // Atomistique et classification périodique
  { code: "CONC-SCI.CHI.REDOX", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-no", "c-redox", "c-demi"] }, // Nombres d'oxydation et équilibrage redox
  { code: "CONC-SCI.CHI.PH", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-ph-calcul", "c-force-acide", "c-pka", "c-hydrolyse"] }, // pH des acides et bases forts et faibles
  { code: "CONC-SCI.CHI.TAMPONS_DOSAGES", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-tampon", "c-courbe-dosage", "c-dosage"] }, // Solutions tampons, dosages et demi-équivalence
  { code: "CONC-SCI.CHI.ORGA", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-isomeres", "c-stereo", "c-familles-orga", "c-esterification", "c-acides-amines"] }, // Isomérie, fonctions, estérification, acides α-aminés
  { code: "CONC-SCI.PHY.DIMENSIONS", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-homogeneite", "p-dimensions", "z-base-derivees"] }, // Analyse dimensionnelle et homogénéité des résultats
  { code: "CONC-SCI.PHY.CINEMATIQUE", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-mrua", "p-distance-aire", "p-projectile-portee", "p-projectile"] }, // Mouvements rectilignes et paraboliques, portée et flèche
  { code: "CONC-SCI.PHY.ENERGIE", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-energie-cinetique", "p-energie-mecanique", "p-plan-incline", "p-travail"] }, // Énergie cinétique, énergie mécanique, plan incliné
  { code: "CONC-SCI.PHY.OSC_GRAV", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-pendule", "p-oscillateur-energie", "p-gravitation", "p-kepler", "p-liberation"] }, // Oscillateurs mécaniques, gravitation et satellites
  { code: "CONC-SCI.PHY.ELEC", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["e-rc", "e-lc", "e-rlc", "e-champ-calcul", "e-lenz"] }, // Circuits RC, RL, LC, RLC ; champs et induction
  { code: "CONC-SCI.PHY.RADIO", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["m-rayons-x", "m-desintegration", "m-demi-vie", "m-activite", "m-liaison", "b-imagerie"] }, // Radioactivité, énergie de liaison et rayons X
  { code: "CONC-SCI.PHY.PHOTON", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["w-celerite", "m-photon", "m-photoelectrique", "m-niveaux"] }, // Ondes, photon, effet photoélectrique, niveaux d'énergie
  { code: "CONC-SCI.PHY.OPTIQUE", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["o-lentille", "o-refraction", "o-vergence", "o-oeil", "o-defauts"] }, // Optique géométrique et œil
  { code: "CONC-SCI.PHY.FLUIDES", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-pression-liquide", "p-archimede", "p-fluides", "t-calorimetrie", "t-latente"] }, // Fluides et chaleur
  { code: "F34.CHEM.ATO.1", subject: "CHEMISTRY", levels: ["FORM_3", "FORM_4"], gens: ["m-noyau", "c-isotopes", "c-couches"] }, // Atomic structure, isotopes and electron configuration
  { code: "F34.CHEM.ATO.2", subject: "CHEMISTRY", levels: ["FORM_3", "FORM_4"], gens: ["c-tableau-place", "c-familles-tableau"] }, // Arrangement of elements in groups and periods
  { code: "F34.CHEM.BON.1", subject: "CHEMISTRY", levels: ["FORM_3", "FORM_4"], gens: ["c-liaisons", "c-formule-ionique", "c-valence"] }, // Ionic and covalent bonding, writing chemical formulae
  { code: "F34.CHEM.ACI.1", subject: "CHEMISTRY", levels: ["FORM_3", "FORM_4"], gens: ["c-acide-base", "c-indicateurs", "c-ph"] }, // Acids, bases and indicators
  { code: "F34.PHY.MEA.1", subject: "PHYSICS", levels: ["FORM_3", "FORM_4"], gens: ["p-unites", "p-instruments", "p-lecture", "p-masse-volumique"] }, // Physical quantities, SI units, mass, volume and density
  { code: "F34.PHY.MEC.1", subject: "PHYSICS", levels: ["FORM_3", "FORM_4"], gens: ["p-pression", "p-pression-liquide", "p-atmosphere"] }, // Pressure in solids, liquids and the atmosphere
  { code: "F34.PHY.MEC.2", subject: "PHYSICS", levels: ["FORM_3", "FORM_4"], gens: ["p-resultante", "p-moment", "p-travail", "p-energie-cinetique", "p-puissance"] }, // Forces, moments, work, energy and power
  { code: "F34.PHY.ELE.1", subject: "PHYSICS", levels: ["FORM_3", "FORM_4"], gens: ["e-electrisation", "e-allumer", "e-mesurer", "e-charge"] }, // Static electricity, simple circuits, current and p.d.
  { code: "F34.PHY.SOU.1", subject: "PHYSICS", levels: ["FORM_3", "FORM_4"], gens: ["w-instruments", "w-propagation", "w-echo"] }, // Production and propagation of sound, echoes
  { code: "GCE-A.CHEM.PHY.1", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-liaisons", "c-vsepr", "c-dative"] }, // Chemical bonding and shapes of molecules (VSEPR)
  { code: "GCE-A.CHEM.PHY.2", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-calorimetrie-reaction", "c-energie-liaison", "c-hess"] }, // Energetics: enthalpy, bond energies and Hess's law
  { code: "GCE-A.CHEM.PHY.3", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-ordre", "c-vitesse-moyenne", "c-facteurs-vitesse", "c-activation"] }, // Reaction kinetics
  { code: "GCE-A.CHEM.PHY.4", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-reversible", "c-kc", "c-le-chatelier", "c-haber"] }, // Chemical equilibria: Kc, Kp, Le Chatelier's principle
  { code: "GCE-A.CHEM.PHY.5", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-ph-calcul", "c-couples", "c-pka", "c-tampon"] }, // Acids, bases, pH and buffer solutions
  { code: "GCE-A.CHEM.INO.1", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-tendances", "c-oxydes", "c-transition", "c-dosage-redox"] }, // Period 3, transition metals and redox titrations
  { code: "GCE-A.CHEM.ORG.1", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-familles-orga", "c-alcanes", "c-isomeres", "c-stereo"] }, // Organic nomenclature, functional groups and isomerism
  { code: "GCE-A.CHEM.PG.3", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-carbonyles", "c-amines", "c-tests-orga"] }, // Carbonyl compounds and amines
  { code: "GCE-A.CHEM.PG.4", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-polymeres", "c-plastiques-tests", "c-spectro-orga"] }, // Polymers and spectroscopy
  { code: "GCE-A.CHEM.PG.1", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-classification", "c-pile", "c-nernst", "c-electrolyse", "c-faraday"] }, // Electrochemistry: electrode potentials and electrolysis
  { code: "GCE-A.CHEM.PG.2", subject: "CHEMISTRY", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["c-halogenes", "c-javel"] }, // The halogens (group 17)
  { code: "GCE-A.PHY.PG.1", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["e-condensateur", "e-rc", "e-capacite-facteurs"] }, // Capacitors: charge, energy and RC circuits
  { code: "GCE-A.PHY.PG.2", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["p-circulaire", "p-centripete", "p-angulaire"] }, // Uniform circular motion
  { code: "GCE-A.PHY.PG.3", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["p-gravitation", "p-champ-gravite", "p-kepler", "p-satellites"] }, // Gravitation: Newton's law, field and satellites
  { code: "GCE-A.PHY.PG.4", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["e-induction", "e-lenz", "e-tige"] }, // Electromagnetic induction
  { code: "GCE-A.PHY.PG.5", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["m-liaison", "m-fission-fusion", "m-fission"] }, // Nuclear physics: binding energy, fission and fusion
  { code: "GCE-A.PHY.PG.6", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["w-interference", "w-proprietes", "w-reseau", "w-stationnaire"] }, // Waves: interference, diffraction and stationary waves
  { code: "GCE-A.PHY.MEA.1", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["p-homogeneite", "z-base-derivees", "p-dimensions", "p-unites"] }, // Physical quantities, SI units and dimensional analysis
  { code: "GCE-A.PHY.THE.1", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["t-etalonnage", "t-echelles", "t-chaleur-lab", "t-melange"] }, // Thermometry and calorimetry
  { code: "GCE-A.PHY.THE.2", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["t-gaz-parfait", "t-cinetique", "t-boyle"] }, // Ideal gases and the kinetic theory
  { code: "GCE-A.PHY.FLD.1", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["e-coulomb", "e-champ", "e-champ-calcul"] }, // Electrostatics: Coulomb's law, field strength, field lines
  { code: "GCE-A.PHY.ELE.1", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["e-generateur", "e-kirchhoff"] }, // D.C. circuits: internal resistance, Kirchhoff's laws
  { code: "GCE-A.PHY.ELE.2", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["e-efficace", "e-rlc", "e-rlc-resonance", "e-puissance-ac"] }, // Alternating currents and RLC circuits
  { code: "GCE-A.PHY.MOD.1", subject: "PHYSICS", levels: ["LOWER_SIXTH", "UPPER_SIXTH"], gens: ["m-photoelectrique", "m-photon", "m-dualite"] }, // Photoelectric effect, photons and quantum nature of light
  { code: "GCE-O.CHEM.STR.1", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["m-noyau", "c-isotopes", "c-couches"] }, // Atomic structure, isotopes and electron configuration
  { code: "GCE-O.CHEM.STR.2", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-tableau-place", "c-familles-tableau", "c-tendances"] }, // The periodic table: groups, periods and trends
  { code: "GCE-O.CHEM.STR.3", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-liaisons", "c-formule-ionique", "c-lewis", "c-equilibrer"] }, // Ionic and covalent bonding, formulae and equations
  { code: "GCE-O.CHEM.MOL.1", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-masse-molaire", "c-mole", "c-volume-molaire"] }, // Relative masses, the mole, molar mass and molar volume
  { code: "GCE-O.CHEM.MOL.2", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-stoechio", "c-concentration", "c-limitant"] }, // Reacting masses and concentration of solutions
  { code: "GCE-O.CHEM.ACI.1", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-acide-base", "c-indicateurs", "c-ph", "c-neutralisation"] }, // Acids and bases, indicators, pH scale, neutralisation
  { code: "GCE-O.CHEM.ACI.2", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-sels-preparer", "c-tests-cations", "c-tests-anions", "c-tests-gaz"] }, // Preparation of salts and analysis of ions and gases
  { code: "GCE-O.CHEM.RED.1", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-oxydant", "c-electrolyse", "c-halogenes"] }, // Oxidation and reduction, electrolysis and the halogens
  { code: "GCE-O.CHEM.RED.2", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-classification", "c-extraction-methode", "c-haut-fourneau", "c-corrosion"] }, // Metals: reactivity series, extraction and rusting
  { code: "GCE-O.CHEM.ENE.1", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-exo-endo", "c-diagramme-energie", "c-facteurs-vitesse", "c-engrais"] }, // Energy changes, reaction rates, soils and fertilisers
  { code: "GCE-O.CHEM.ORG.1", subject: "CHEMISTRY", levels: ["FORM_5"], gens: ["c-alcanes", "c-alcenes", "c-alcools", "c-carbonyles", "c-formules-brutes"] }, // Alkanes, alkenes, alcohols and carboxylic acids
  { code: "GCE-O.PHY.MEC.1", subject: "PHYSICS", levels: ["FORM_5"], gens: ["p-unites", "p-instruments", "p-lecture", "p-masse-volumique"] }, // Physical quantities, SI units, instruments and density
  { code: "GCE-O.PHY.MEC.2", subject: "PHYSICS", levels: ["FORM_5"], gens: ["p-graphe-mouvement", "p-mrua", "p-newton2", "p-qdm"] }, // Motion, Newton's laws and momentum
  { code: "GCE-O.PHY.MEC.3", subject: "PHYSICS", levels: ["FORM_5"], gens: ["p-moment", "p-hooke", "p-travail", "p-puissance", "p-rendement"] }, // Moments, Hooke's law, work, energy, power and efficiency
  { code: "GCE-O.PHY.MEC.4", subject: "PHYSICS", levels: ["FORM_5"], gens: ["p-pression", "p-pression-liquide", "p-atmosphere", "p-manometre"] }, // Pressure in solids, liquids and gases
  { code: "GCE-O.PHY.THE.1", subject: "PHYSICS", levels: ["FORM_5"], gens: ["t-thermometres", "t-calorimetrie", "t-latente", "t-transferts"] }, // Thermometers, specific and latent heat, heat transfer
  { code: "GCE-O.PHY.THE.2", subject: "PHYSICS", levels: ["FORM_5"], gens: ["t-boyle", "t-charles", "t-charles-graphe"] }, // The gas laws
  { code: "GCE-O.PHY.WAV.1", subject: "PHYSICS", levels: ["FORM_5"], gens: ["w-onde", "o-reflexion", "o-refraction", "o-reflexion-totale", "w-spectre-em"] }, // Wave properties and the electromagnetic spectrum
  { code: "GCE-O.PHY.WAV.2", subject: "PHYSICS", levels: ["FORM_5"], gens: ["o-lentille", "o-lentille-div", "o-lentilles-types"] }, // Thin lenses and ray diagrams
  { code: "GCE-O.PHY.WAV.3", subject: "PHYSICS", levels: ["FORM_5"], gens: ["w-echo", "w-son", "w-son-types"] }, // Sound: speed, echoes, pitch and loudness
  { code: "GCE-O.PHY.ELE.1", subject: "PHYSICS", levels: ["FORM_5"], gens: ["e-electrisation", "e-charge", "e-ohm", "e-caracteristique"] }, // Static electricity, current, resistance and Ohm's law
  { code: "GCE-O.PHY.ELE.2", subject: "PHYSICS", levels: ["FORM_5"], gens: ["e-serie-derivation", "e-association", "e-energie", "e-facture"] }, // Series and parallel circuits, energy, power and cost
  { code: "GCE-O.PHY.ELE.3", subject: "PHYSICS", levels: ["FORM_5"], gens: ["e-poles", "e-solenoide", "e-induction", "e-transformateur"] }, // Magnetism, electromagnets, induction and transformers
  { code: "GCE-O.PHY.ATO.1", subject: "PHYSICS", levels: ["FORM_5"], gens: ["m-rayonnements", "m-demi-vie", "e-conducteurs", "e-semiconducteurs"] }, // Radioactivity, half-life, conductors and semiconductors
  { code: "L6.CHI.BON.1", subject: "CHEMISTRY", levels: ["LOWER_SIXTH"], gens: ["c-vsepr", "c-polarite", "c-lewis"] }, // Shapes of molecules and ions (VSEPR), molecular polarity
  { code: "L6.CHI.ENE.1", subject: "CHEMISTRY", levels: ["LOWER_SIXTH"], gens: ["c-hess", "c-energie-liaison", "c-calorimetrie-reaction"] }, // Enthalpy changes, Hess's law and average bond energies
  { code: "L6.PHY.MEA.1", subject: "PHYSICS", levels: ["LOWER_SIXTH"], gens: ["p-homogeneite", "z-base-derivees", "p-dimensions"] }, // Base and derived SI quantities, dimensions, homogeneity
  { code: "L6.PHY.ELE.1", subject: "PHYSICS", levels: ["LOWER_SIXTH"], gens: ["e-generateur", "e-energie", "e-piles-association"] }, // E.m.f., internal resistance, terminal p.d. and load power
  { code: "CL1.CHITI.1", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["TI"], gens: ["c-pile", "c-electrolyse", "c-corrosion", "c-galvano"] }, // Piles, électrolyse et corrosion
  { code: "CL1.CHITI.2", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["TI"], gens: ["c-alcanes", "c-alcenes", "c-polymeres", "c-plastiques-tests"] }, // Hydrocarbures et polymères
  { code: "CL1.PHY.TRAVAIL", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["p-travail", "p-travail-signe", "p-puissance"] }, // Travail d'une force constante, puissance mécanique
  { code: "CL1.PHY.EC", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["p-energie-cinetique", "p-travail-signe"] }, // Énergie cinétique et théorème de l'énergie cinétique
  { code: "CL1.PHY.EP", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["p-energie-potentielle", "p-energie-mecanique"] }, // Énergie potentielle de pesanteur et énergie mécanique
  { code: "CL1.PHY.CALOR", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["t-calorimetrie", "t-chaleur-lab", "t-latente", "t-melange"] }, // Calorimétrie : chaleur, capacité thermique, équilibre
  { code: "CL1.PHY.CHAMP_ELEC", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["e-champ", "e-champ-calcul", "e-potentiel"] }, // Champ électrostatique, force électrique et travail
  { code: "CL1.PHY.GENERATEURS", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["e-generateur", "e-recepteur"] }, // Générateurs et récepteurs : point de fonctionnement
  { code: "CL1.PHY.OPTIQUE", subject: "PHYSICS", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["o-lentille", "o-vergence", "o-instruments", "o-instruments-tri"] }, // Lentilles minces et instruments d'optique
  { code: "CL1.CHI.HYDROCARBURES", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["c-alcanes", "c-alcenes", "c-aromatiques"] }, // Hydrocarbures : alcanes, alcènes, alcynes, benzène
  { code: "CL1.CHI.ALCOOLS", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["c-alcools", "c-classes-alcools", "c-oxydation-alcools", "c-tests-orga"] }, // Alcools, oxydation ménagée ; aldéhydes et cétones
  { code: "CL1.CHI.REDOX", subject: "CHEMISTRY", levels: ["PREMIERE"], tracks: ["C", "D"], gens: ["c-redox", "c-pile", "c-dosage-redox"] }, // Oxydoréduction en solution, piles, dosages
  { code: "REC.CX.CHI.BT_CHIMIE", subject: "CHEMISTRY", levels: ["BT"], gens: ["c-engrais", "c-voie-seche", "c-familles-orga", "c-masse-molaire", "c-mole"] }, // Engrais NPK, aluminothermie, alcools et acides carboxyliques
  { code: "REC.CG.PHY.CINEMATIQUE", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-vitesse", "p-graphe-mouvement", "p-mrua", "p-chute", "p-distance-aire"] }, // Vitesse, accélération, MRU, MRUA, chute libre
  { code: "REC.CG.PHY.DYNAMIQUE", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["p-newton-calcul", "p-poids", "p-travail", "p-energie-cinetique", "p-puissance"] }, // Lois de Newton, poids, travail, énergie et puissance
  { code: "REC.CG.PHY.ELECTRICITE", subject: "PHYSICS", levels: ["CONCOURS_BAC"], gens: ["e-ohm", "e-association", "e-energie", "e-kirchhoff", "e-efficace"] }, // Loi d'Ohm, résistances, Kirchhoff, courant alternatif
  { code: "REC.CS.CHI.AGRI", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-engrais", "c-ph", "c-sol-ph"] }, // pH du sol, chaulage et engrais minéraux
  { code: "REC.CX.CHI.ATOMES", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["m-noyau", "c-couches", "c-tableau-place", "c-liaisons"] }, // Structure de l'atome, classification, liaisons
  { code: "REC.CX.CHI.SOLUTIONS", subject: "CHEMISTRY", levels: ["CONCOURS_BAC"], gens: ["c-concentration", "c-dissolution", "c-dilution", "c-ph-calcul"] }, // Concentration molaire, dilution d'une solution, pH
  { code: "REC.TE.PHY.CHIMIE", subject: "CHEMISTRY", levels: ["CAP"], gens: ["c-melanges", "c-compter-atomes", "c-types-reaction", "c-ph", "c-corrosion"] }, // Corps purs, réactions, acides et bases, métaux
  { code: "REC.TE.PHY.ENERGIE", subject: "PHYSICS", levels: ["CAP"], gens: ["p-travail", "p-puissance", "p-rendement", "e-energie", "e-facture"] }, // Énergie, puissance, travail, rendement et facture
  { code: "REC.TE.PHY.MECA", subject: "PHYSICS", levels: ["CAP"], gens: ["p-vitesse", "p-poids", "p-pression", "p-moment", "p-levier"] }, // Vitesse, force, poids, pression, moment, levier
  { code: "CL2.PC.MEC.1", subject: "PHYSICS", levels: ["SECONDE"], gens: ["p-relativite", "p-mouvement-types", "p-vitesse", "p-graphe-mouvement"] }, // Décrire un mouvement : référentiel, trajectoire, vitesse
  { code: "CL2.PC.MEC.2", subject: "PHYSICS", levels: ["SECONDE"], gens: ["p-poids", "p-equilibre-2", "p-equilibre-3", "p-inertie"] }, // Forces, poids, équilibre ; principe de l'inertie
  { code: "CL2.PC.ELE.1", subject: "PHYSICS", levels: ["SECONDE"], gens: ["e-association", "e-caracteristique", "e-generateur"] }, // Dipôles passifs et actifs : résistances, générateurs
  { code: "CL2.PC.OPT.1", subject: "PHYSICS", levels: ["SECONDE"], gens: ["o-lentille", "o-vergence", "o-focale-lab"] }, // Lentilles minces : images, relation de conjugaison
  { code: "CL2.PC.CHI.1", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["m-noyau", "c-isotopes", "c-couches", "c-ions"] }, // Structure de l'atome : noyau, électrons, ions
  { code: "CL2.PC.CHI.2", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-tableau-place", "c-familles-tableau", "c-liaisons", "c-lewis"] }, // Classification périodique et liaisons chimiques
  { code: "CL2.PC.CHI.3", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-mole", "c-masse-molaire", "c-dissolution", "c-dilution"] }, // Mole, concentration, préparation d'une solution
  { code: "CL2.PC.CHI.4", subject: "CHEMISTRY", levels: ["SECONDE"], gens: ["c-equilibrer", "c-limitant", "c-conservation"] }, // Réaction chimique : équation-bilan, bilan de matière
  { code: "TLE-TI.CHI.ACIDE_BASE", subject: "CHEMISTRY", levels: ["TERMINALE"], tracks: ["TI"], gens: ["c-ph-calcul", "c-force-acide", "c-pka", "c-predominance"] }, // pH, acides et bases, Ka, pKa et prédominance
  { code: "TLE-TI.PHY.NEWTON", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["TI"], gens: ["p-bilan-forces", "p-decomposer", "p-newton-calcul", "p-plan-incline"] }, // Lois de Newton et théorème du centre d'inertie
  { code: "TLE-TI.PHY.RC", subject: "PHYSICS", levels: ["TERMINALE"], tracks: ["TI"], gens: ["e-rc", "e-condensateur"] }, // Condensateur et dipôle RC
];
/** Notions d'informatique rangées dans le programme de sciences de 3e : hors de la physique et de la chimie. */
export const PREPA_HORS_SCIENCES: readonly string[] = ["BEPC-SCI.INFO.1", "BEPC-SCI.INFO.2", "BEPC-SCI.INFO.3", "BEPC-SCI.INFO.4", "BEPC-SCI.INFO.5"];
