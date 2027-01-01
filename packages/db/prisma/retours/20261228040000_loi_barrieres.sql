-- Retour des cinq migrations de L'Académie des Sceaux (20261228040001 à 05). À lancer seulement si l'on
-- revient au code d'avant et que l'on veut aussi rendre la base identique. Garder les tables ne gêne rien.
-- Le script s'arrête, sans rien toucher, dès qu'un élève est inscrit à une campagne.
BEGIN;
DO $$ BEGIN IF EXISTS (SELECT 1 FROM barrier_participants) OR EXISTS (SELECT 1 FROM barrier_campaigns) THEN RAISE EXCEPTION 'Des campagnes existent : demander à maek avant d''effacer quoi que ce soit.'; END IF; END $$;
DROP TABLE barrier_feed, barrier_events, barrier_missions, barrier_laws, barrier_pacts, barrier_proposals, barrier_alliances, barrier_trials, barrier_clashes,
  barrier_points, barrier_participants, barrier_colonies, barrier_scopes, barrier_campaigns, barrier_settings CASCADE;
DROP FUNCTION IF EXISTS app.barrier_points_append_only(), app.hosts_campaign(uuid), app.plays_as(uuid), app.my_barrier_ids(uuid), app.sees_campaign(uuid);
DROP TYPE "BarrierFormat", "BarrierStatus";
UPDATE play_modes p SET code = 'roi-des-fleaux', name = 'Roi des Fléaux', name_en = NULL, updated_at = now()
  FROM universes u WHERE u.id = p.universe_id AND u.code = 'academie-des-sceaux' AND p.code = 'la-loi-des-barrieres';
DELETE FROM _prisma_migrations WHERE migration_name LIKE '2026122804%';
COMMIT;
