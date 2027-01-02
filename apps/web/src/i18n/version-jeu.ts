/** Le choix entre la 3D et la version Classique, commun à tous les univers. */
const fr = {
  titre: "Comment veux-tu jouer ?", legende: "Version du jeu", d3: "3D", classique: "Classique",
  d3Mot: "Décors en volume, lumières et gestes du doigt. Environ 1 Mo à charger par jeu, et un peu plus de batterie.",
  classiqueMot: "Les dessins d'avant. Plus léger pour un petit téléphone ou une connexion lente.",
  ensemble: "Les deux versions jouent ensemble : mêmes élèves, mêmes questions, mêmes points. Tu peux changer quand tu veux, même pendant une partie.",
  vers3d: "Passer en 3D", versClassique: "Passer en Classique", bientot: "Ça change à la fin de la manche.", charge: "La 3D arrive…",
  sans: "Cet appareil ne sait pas afficher la 3D : tu joues en Classique.", repli: "La 3D ne tient pas sur cet appareil. Tu continues en Classique, au même endroit.",
  image: "Finesse de la 3D", niveaux: { auto: "Automatique", haute: "Belle", moyenne: "Moyenne", legere: "Légère" },
};
const en: typeof fr = {
  titre: "How do you want to play?", legende: "Game version", d3: "3D", classique: "Classic",
  d3Mot: "Solid scenery, lighting and finger gestures. About 1 MB to load per game, and a little more battery.",
  classiqueMot: "The drawings from before. Lighter, for a small phone or a slow connection.",
  ensemble: "Both versions play together: same students, same questions, same points. Switch whenever you like, even during a match.",
  vers3d: "Switch to 3D", versClassique: "Switch to Classic", bientot: "It changes at the end of this round.", charge: "3D is on its way…",
  sans: "This device can't show 3D, so you play in Classic.", repli: "3D doesn't hold up on this device. You carry on in Classic, right where you were.",
  image: "3D detail", niveaux: { auto: "Automatic", haute: "High", moyenne: "Medium", legere: "Light" },
};
export const versionJeu = { fr, en };
