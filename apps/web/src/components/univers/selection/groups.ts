/** Les quatre familles du Cratère, dans l'ordre où on les rencontre en descendant les gradins. */
export const GROUPS = [
  ["epreuves", ["selection-des-100", "test-d-eveil", "defi-du-genie", "revanche"]],
  ["duels", ["duel-des-egos", "vol-de-talent", "roi-contre-tous", "alliance-temporaire"]],
  ["equipes", ["match-3-contre-3", "duel-2-contre-2", "ligue-des-academies", "contrat-des-academies", "match-des-5-meilleurs"]],
  ["eliminations", ["premiere-selection", "zone-des-repeches", "double-elimination", "classement-des-egos", "dernier-ego"]],
] as const satisfies readonly (readonly [string, readonly string[]])[];
