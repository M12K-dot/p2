-- Défait la migration 20261228060000_monde_partage. À lancer à la main, jamais par un build.
-- D'abord remettre en ligne une version de l'application qui ne lit pas cette table.
-- La table contient les villes bâties par les élèves : elles sont perdues. Rien d'autre n'en dépend.
BEGIN;
DROP TABLE IF EXISTS shared_worlds;
DELETE FROM _prisma_migrations WHERE migration_name = '20261228060000_monde_partage';
COMMIT;
