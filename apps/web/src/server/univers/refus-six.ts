/** Six sur le Terrain : ce qu'on répond quand un choix n'est pas permis. Français, anglais. */
export const REFUS_SIX: Record<string, [string, string]> = {
  "sans-enonce": ["Trop peu d'énoncés se prêtent aux signes avec ce choix. Prends plus de matières.", "Too few questions suit hand signs with that choice. Pick more subjects."],
  "pas-en-rythme": ["L'éclair ne se donne qu'à un partenaire qui vient de réussir.", "A quick pass only goes to a partner who has just got one right."],
  "filet-haut": ["Filet haut : pas de passe facile ici.", "High net: no easy pass here."],
  "geste-deja-fait": ["Ce geste est déjà dans ta suite : choisis-en un autre.", "That move is already in your sequence: pick another."],
  "plus-de-changement": ["Tu n'as plus de changement : garde ton joueur.", "You have no substitutions left: keep your player on."],
  "carte-au-repos": ["Cette carte se repose encore un échange.", "That card is resting for one more rally."],
  "il-se-repose": ["En face, cette carte se repose : il ne peut pas la jouer.", "That card is resting on the other side: it can't be played."],
  "pas-ton-ballon": ["Ce ballon n'est pas de ton côté, ou il est déjà relevé.", "That ball isn't on your side, or it has already been saved."],
  "trop-de-signes": ["Trop de signes : choisis les plus utiles.", "Too many signs: keep the most useful ones."],
  "pas-ton-joueur": ["Donne ta confiance à un joueur de ton équipe.", "Put your trust in a player on your own team."],
  "pas-au-filet": ["Tu es derrière : relance ou appuie.", "You're in the back row: return or support."],
  "au-filet": ["Tu es au filet : frappe ou bloque.", "You're at the net: hit or block."],
  "temps-mort-pris": ["Le temps mort est déjà pris.", "The time-out has already been used."],
  "plus-d-elan": ["Tu n'as plus d'élan à donner.", "You have no power moves left."],
};
