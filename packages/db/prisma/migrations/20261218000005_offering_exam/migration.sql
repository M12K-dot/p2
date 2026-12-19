-- Carte des matières : code d'épreuve officiel et coefficient à l'examen,
-- renseignés seulement quand une source les donne.
ALTER TABLE "subject_offerings" ADD COLUMN "exam_subject_code" TEXT,
ADD COLUMN "coefficient" DECIMAL(4,1);
ALTER TABLE "subject_offerings" ADD CONSTRAINT "subject_offerings_coefficient_positive" CHECK ("coefficient" IS NULL OR "coefficient" > 0);
