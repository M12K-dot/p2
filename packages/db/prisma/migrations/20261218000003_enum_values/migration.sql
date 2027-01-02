-- Valeurs d'énumération ajoutées dans une migration à part : PostgreSQL
-- interdit d'utiliser une nouvelle valeur dans la transaction qui l'ajoute.
ALTER TYPE "ContentStatus" ADD VALUE IF NOT EXISTS 'IN_REVIEW' BEFORE 'PUBLISHED';
ALTER TYPE "RoleCode" ADD VALUE IF NOT EXISTS 'REVIEWER';
