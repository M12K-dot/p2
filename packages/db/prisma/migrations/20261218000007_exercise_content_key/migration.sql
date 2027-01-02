-- Clé stable d'un exercice dans le paquet de son chapitre : un réimport
-- met à jour l'exercice existant (et garde l'historique des tentatives)
-- au lieu d'en créer un nouveau.
ALTER TABLE "exercises" ADD COLUMN "content_key" TEXT;
CREATE UNIQUE INDEX "exercises_chapter_content_key_key" ON "exercises" ("chapter_id", "content_key") WHERE "content_key" IS NOT NULL;
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_content_key_format" CHECK ("content_key" IS NULL OR "content_key" ~ '^[a-z0-9][a-z0-9._-]{0,59}$');
