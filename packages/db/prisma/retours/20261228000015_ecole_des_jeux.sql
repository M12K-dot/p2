-- Défait la migration 20261228000015_ecole_des_jeux. À lancer à la main, jamais par un build.
-- D'abord fermer l'univers et remettre en ligne une version de l'application qui ne lit pas ces tables.
-- Elles contiennent les saisons, les points virtuels, leur registre et les spectateurs : tout cela est perdu.
-- Les parties, l'XP et les progressions restent. La fiche de l'univers reste aussi, fermée.
BEGIN;
CREATE OR REPLACE FUNCTION app.sees_match(m uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT app.hosts_match(m)
      OR EXISTS (SELECT 1 FROM match_seats s WHERE s.match_id = m AND s.student_id = auth.uid())
      OR EXISTS (SELECT 1 FROM matches x JOIN class_memberships k ON k.class_id IN (x.class_id, x.rival_class_id) WHERE x.id = m AND x.access = 'CLASS' AND k.student_id = auth.uid() AND k.status = 'ACTIVE')
      OR EXISTS (SELECT 1 FROM matches x JOIN students s ON s.academic_level_id = x.academic_level_id WHERE x.id = m AND x.access = 'LEVEL' AND x.status = 'LOBBY' AND s.user_id = auth.uid());
$$;
DROP TABLE IF EXISTS match_watchers, universe_ledger, universe_wallets, universe_standings, universe_seasons, universe_settings;
DROP FUNCTION IF EXISTS app.ledger_is_append_only();
DELETE FROM _prisma_migrations WHERE migration_name = '20261228000015_ecole_des_jeux';
COMMIT;
