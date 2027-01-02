-- Défait la migration 20261228000014_cites_libres. À lancer à la main, jamais par un build.
-- D'abord fermer l'univers et remettre en ligne une version de l'application qui ne lit pas ces tables.
-- Elles contiennent les mondes, les guildes, les bulletins et les traces des élèves : tout cela est perdu.
-- Les parties, l'XP et les progressions restent. Rien d'autre n'en dépend.
BEGIN;
DROP TABLE IF EXISTS free_deeds, free_ballots, free_members, free_worlds;
DELETE FROM app_settings WHERE key = 'cites-libres.monde';
DELETE FROM _prisma_migrations WHERE migration_name = '20261228000014_cites_libres';
COMMIT;
