/** Les noms que l'interface donne aux équipes d'une rivalité et aux villes du championnat, dans l'ordre des numéros du moteur. */
export const EQUIPES: Readonly<Record<"fr" | "en", readonly string[]>> = {
  fr: ["Les Tisserins", "Les Calaos", "Les Pangolins", "Les Touracos", "Les Antilopes", "Les Crabes", "Les Salamandres", "Les Hérons", "Les Scorpions", "Les Hippocampes", "Les Vervets", "Les Marabouts"],
  en: ["The Weavers", "The Hornbills", "The Pangolins", "The Turacos", "The Antelopes", "The Crabs", "The Salamanders", "The Herons", "The Scorpions", "The Seahorses", "The Vervets", "The Marabous"],
};
export const VILLES = ["Douala", "Yaoundé", "Bafoussam", "Garoua", "Bamenda", "Maroua", "Ngaoundéré", "Bertoua", "Ebolowa", "Kribi", "Limbe", "Buea", "Kumba", "Edéa", "Dschang", "Foumban"] as const;
