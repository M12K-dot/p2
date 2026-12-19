-- Un élève ouvre un chapitre par son adresse /eleve/chapitre/<slug> dans sa
-- classe : le slug doit donc être unique par classe, toutes matières confondues.
CREATE UNIQUE INDEX "chapters_academic_level_id_slug_key" ON "chapters" ("academic_level_id", "slug");
