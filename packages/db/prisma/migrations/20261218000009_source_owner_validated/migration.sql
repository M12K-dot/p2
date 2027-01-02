-- Statut d'une source validée par le responsable du contenu, sans texte officiel lu.
-- Valeur d'enum dans sa propre migration (utilisable seulement après COMMIT).
ALTER TYPE "SourceStatus" ADD VALUE 'OWNER_VALIDATED';
