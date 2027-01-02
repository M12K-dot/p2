/** Où sont les choses dans la salle des ventes. L'atelier et la scène lisent les mêmes mesures. Mètres, la salle regarde vers +Z. */
export const SALLE = { x: 5.2, h: 8.2, dos: -6.2, face: 7 } as const;
/** Le long comptoir : dessus, arrière, avant, où ses ailes commencent, leur angle. */
export const COMPTOIR = { y: 1.02, dos: -0.06, face: 0.64, aile: 0.86, angle: 0.3 } as const;
export const GRADIN = { y: 0.4, z: -1.72 } as const;
export const CHAIRE = { x: 1.1, y: 1.34, z: -3.25 } as const;
/** La caisse : sa taille, et où elle pend. */
export const CAISSE = { l: 0.94, h: 0.66, p: 0.6 } as const;
export const TAS: readonly (readonly [number, number])[] = [[-0.61, 0.34], [-0.355, 0.38], [-0.1, 0.36]];
export const PLATEAU = [0.4, 0.35] as const;
/** Le port : hauteur de l'eau, bord du quai, sa longueur vers le fond. */
export const QUAI = { eau: -0.78, bord: -0.28, long: 15 } as const;
/** Barge, voilier, grand navire : leur place au ras de l'eau, leur cap, leur taille (long, large), et où tombe ce qu'on y lance. */
export const BATEAUX = [{ p: [0.72, -1.7], ry: 1.62, t: [3.5, 1.5], pont: [0.1, 0.34] }, { p: [0.82, -6.1], ry: 1.5, t: [4.4, 1.5], pont: [0.55, 0.62] }, { p: [3.2, -13.2], ry: 0.03, t: [11.5, 3.2], pont: [-2.6, 1.75] }] as const;
/** Le marché : les cinq paniers sur l'étal en gradin, leur mât de cours, la balance et le coffre du dépôt. */
export const ETAL = { y: 0.94, haut: 1.12, paniers: [[-0.84, 0.94, 0.46], [-0.43, 1.12, 0.06], [0, 0.94, 0.5], [0.43, 1.12, 0.06], [0.84, 0.94, 0.46]], mat: [0.15, 0.62], balance: [0.44, 0.94, 0.94], coffre: [-0.37, 0.94, 0.98] } as const;
/** Hauteur de la bague sur le mât, pour un cours de 6 à 60. */
export const hautCours = (c: number) => 0.2 + (Math.max(6, Math.min(60, c)) - 6) / 54 * 0.5;
/** Le pont : pas d'une travée, demi-largeur du tablier, niveau du fleuve. L'autre rive commence à z = 0 : on marche vers elle. */
export const PONT = { pas: 1.06, demi: 1.2, fleuve: -8.5, rive: 0.62 } as const;
/** Le tablier pend un peu : sa hauteur à la profondeur `z`, pour un pont long de `l`. */
export const tablier = (z: number, l: number) => (z > -0.2 || z < -l - 0.2 ? 0 : -0.3 * Math.sin((Math.max(0, Math.min(1, -z / l))) * Math.PI));
/** L'atelier : le plan de travail, les quatre étals miniatures, leur étage, la sébile où l'on pose sa somme. */
export const ETABLI = { y: 0.9, etals: [[-0.7, 0.58], [-0.38, 0.02], [0.38, 0.02], [0.7, 0.58]], etage: 0.17, rez: 0.2, sebile: [0, 0.9, 0.78] } as const;
/** Le puits : rayon, niveau de l'eau, hauteur des pieds tout au fond, demi-ouverture de l'arc bâti, tablette des tâches. Le jour est à y = 0. */
export const PUITS = { r: 2.45, eau: -8.9, fond: -7.9, arc: 2.02, poutre: 2.95, z: 0.1, taches: [[-0.73, 0.32], [-0.26, 0.6], [0.26, 0.6], [0.73, 0.32]], tablette: 0.74, treuil: [0.27, 1.08, 0.36] } as const;
/** Le bureau de poste : son bureau, ce qu'on y choisit, le sous-main au centre ; au fond, trois guichets. */
export const POSTE = { y: 0.92, tampons: [-0.91, -0.68, -0.45], liasses: [0.45, 0.68, 0.91], trois: [-0.6, 0, 0.6], devant: 0.62, but: [0, 0.94, 0.2], seule: [-0.76, 0.92, 0.3], fenetres: [-1.32, 1.32, 0], fond: -2.95, tablette: 1.06 } as const;
/** Le compartiment : la table entre deux banquettes, les rangées d'allumettes qui vont vers la fenêtre, le râtelier des lanternes. */
export const WAGON = { y: 0.76, l: 0.47, pres: 0.52, loin: -0.98, siege: 0.47, x: 0.82, mur: -1.2, pas: 0.1, rangs: [-0.27, 0, 0.27], boite: [-0.34, 0.76, 0.66], tringle: [0.34, 0.27, 1.98, -0.62] } as const;
/** Le marché sur l'eau : le comptoir de notre pirogue, la corde à billets au-dessus, les six caisses devant, la lampe. */
export const MARE = { eau: -0.42, y: 0.84, billets: 0.42, lampe: [0, 0.84, 0.14], corde: 2.34, cordeZ: 0.16, caisses: [0.305, 0.42, 0.93], cote: 0.27 } as const;
/** La tour : hauteur d'un étage, décalage des paliers, leur taille, le mur de briques derrière. Le sommet est à y = 26. */
export const TOUR = { haut: 26, h: 1.8, x: 0.5, l: 1.3, p: 0.95, mur: -0.85, demi: 1.75 } as const;
/** L'entrepôt : où monte la pile, la taille d'une caisse, le banc à deux hauteurs où attendent les sujets, le grand coffre, la poutre du palan. */
export const DEPOT = { pile: [0.06, -0.38], palette: 0.5, cote: 0.36, banc: [[-0.84, 0.36, 1.0], [-0.42, 0.62, 0.62], [0, 0.36, 1.04], [0.42, 0.62, 0.62], [0.84, 0.36, 1.0]], quatre: [[-0.66, 0.36, 1.0], [-0.23, 0.62, 0.62], [0.23, 0.36, 1.02], [0.66, 0.62, 0.62]], coffre: [1.2, 0, -1.0], poutre: 3.5, moi: [-0.74, 0, -0.12] } as const;
/** L'étude : les deux pupitres, leur feuille penchée, le haut des lignes et leur pas, selon le nombre de clauses. */
export const ETUDE = { x: 0.56, y: 0.72, z: 0.46, l: 0.96, h: 0.96, pente: -0.5, haut: 0.35, pas: 0.118, signe: -0.39 } as const;
/** La grande halle sous la crue : niveau de l'eau, les trois piliers, leur taille, la nacelle qui met à l'abri, et où l'on se tient. */
export const HALLE = { eau: 0.16, piliers: [-0.98, 0, 0.98], z: -0.95, r: 0.2, h: 3.3, nacelle: [-0.49, 1.95, -0.45], moi: [0.49, 0, 0.1] } as const;
/** La salle du tri : le pupitre, l'établi et la presse de chaque côté, le tube d'où tombe la facture, la colonne de la réserve. */
export const TRI = { y: 0.86, tache: [-0.56, 0.86, 0.3], effort: [0.74, 0.86, 0.3], facture: [0, 0.89, 0.42], tube: [0, 2.75, 0.2], colonne: [-0.97, 0.86, 0.26] } as const;
/** La terrasse : la table ronde de la maquette, ses six maisons sur deux rangs, l'étui à fanions devant. */
export const MAQUETTE = { y: 0.74, z: 0.3, r: 1.06, maisons: [[-0.4, -0.34], [0.4, -0.34], [0.8, 0.06], [0.46, 0.8], [-0.46, 0.8], [-0.8, 0.06]], etui: [0, 0.74, 1.04], moi: [0, 0, -0.98] } as const;
/** La hauteur d'une maison de la maquette, pour un cours de 5 à 90. */
export const hautMaison = (c: number) => 0.62 + 0.012 * Math.max(5, Math.min(90, c)) + 0.06 * Math.sqrt(Math.max(5, Math.min(90, c)));
