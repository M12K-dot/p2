/** Combats de fin de classe : un personnage par classe, matière et groupe de séries. */
const NAMES: Record<string, string> = {
  "CM2 MATH": "Le Jury du CEP", "CM2 SCIENCES": "La Gardienne de la forêt",
  "CM2 LANGUE_FRANCAISE": "Le Griot des mots", "CM2 HISTORY": "La Mémoire des ancêtres", "CM2 GEOGRAPHY": "Le Maître des cartes", "CM2 ECM": "Le Doyen du conseil",
  "CM2 ANGLAIS": "Le Crieur de Bamenda", "CM2 ICT": "Le Virus masqué", "CM2 EDUCATION_ARTISTIQUE": "Le Sculpteur de masques", "CM2 EPS": "Le Champion du stade", "CM2 CULTURES_NATIONALES": "Le Vieux Conteur",
  "CLASS_6 MATH": "The Market Queen of Kumba", "CLASS_6 SCIENCES": "The Keeper of Mount Oku Forest",
  "CLASS_6 ENGLISH_LANGUAGE": "The Town Crier of Buea", "CLASS_6 HISTORY": "The Memory Keeper", "CLASS_6 GEOGRAPHY": "The Mapmaker of Victoria Bay", "CLASS_6 CITIZENSHIP": "The Elder of the Council", "CLASS_6 ICT": "The Masked Virus",
  "CLASS_6 FRENCH": "The Storyteller of Two Rivers",
  "QUATRIEME PCT": "Le Passeur du Nkam", "TROISIEME PCT": "Le Veilleur d'Édéa",
  "SECONDE PHYSICS": "Le Géant de Song Loulou", "SECONDE CHEMISTRY": "Le Teinturier de Ndop",
  "PREMIERE PHYSICS C,E": "Le Maître de Lagdo", "PREMIERE PHYSICS D,TI": "Le Gardien de Memve'ele", "PREMIERE CHEMISTRY C,D,E": "La Reine des alambics", "PREMIERE CHEMISTRY TI": "Le Soudeur de Bonabéri",
  "TERMINALE PHYSICS C,E": "Le Titan de Nachtigal", "TERMINALE PHYSICS D": "Le Souffle du mont Cameroun", "TERMINALE PHYSICS TI": "L'Écho des monts Mandara", "TERMINALE CHEMISTRY C,D,E": "Le Savant de Ngoa-Ekellé", "TERMINALE CHEMISTRY TI": "Le Chimiste de l'ombre",
  "FORM_1 PHYSICS": "The Weaver of Bamenda", "FORM_1 CHEMISTRY": "The Potter of Nsei", "FORM_2 PHYSICS": "The Blacksmith of Babungo", "FORM_2 CHEMISTRY": "The Dyer of Ndop",
  "FORM_3 PHYSICS": "The Echo of Lake Awing", "FORM_3 CHEMISTRY": "The Salt Keeper of Mamfe", "FORM_4 PHYSICS": "The Drummer of Kumbo", "FORM_4 CHEMISTRY": "The Soap Maker of Idenau",
  "FORM_5 PHYSICS": "The Lightning of Mount Oku", "FORM_5 CHEMISTRY": "The Furnace of Limbe", "LOWER_SIXTH PHYSICS": "The Giant of Kilum", "LOWER_SIXTH CHEMISTRY": "The Alchemist of Tiko",
  "UPPER_SIXTH PHYSICS": "The Star Reader of Nkambe", "UPPER_SIXTH CHEMISTRY": "The Grand Chemist of Buea",
  "CAP PHYSICS": "Le Contremaître", "CAP CHEMISTRY": "Le Fondeur", "BTS_1 PHYSICS": "Le Chef d'atelier", "BTS_1 CHEMISTRY": "Le Chef de laboratoire", "BTS_2 PHYSICS": "Le Maître des turbines",
  "CONCOURS_BAC PHYSICS": "Le Jury de physique", "CONCOURS_BAC CHEMISTRY": "Le Jury de chimie",
};
export const bossOf = (c: { level: string; subject: string; tracks: readonly string[] }): string | null => NAMES[[c.level, c.subject, c.tracks.join(",")].join(" ").trim()] ?? null;
export const BOSS_KEYS = Object.keys(NAMES);
