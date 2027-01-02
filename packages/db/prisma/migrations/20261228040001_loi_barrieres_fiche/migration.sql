-- Mode 15 de L'Académie des Sceaux : la fiche « Roi des Fléaux », jamais construite ni ouverte, devient
-- « La Loi des Barrières ». Son roi revient comme finale de campagne. Rien n'est effacé.
UPDATE play_modes p SET code = 'la-loi-des-barrieres', name = 'La Loi des Barrières', name_en = 'The Law of Barriers', updated_at = now()
FROM universes u WHERE u.id = p.universe_id AND u.code = 'academie-des-sceaux' AND p.code = 'roi-des-fleaux'
  AND NOT EXISTS (SELECT 1 FROM play_modes x WHERE x.universe_id = p.universe_id AND x.code = 'la-loi-des-barrieres');
