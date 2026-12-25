-- Épreuves ajoutées par les élèves : leur texte, les questions reconnues, les
-- épreuves blanches et les signalements. Ajouts seulement : l'ancien code
-- continue de tourner avec cette base.

CREATE TYPE "ExamSource" AS ENUM ('TEXT', 'PDF', 'PHOTO');
CREATE TYPE "ExamConfidence" AS ENUM ('SURE', 'UNSURE', 'UNKNOWN', 'CHOSEN');

CREATE TABLE "exam_papers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "subject_code" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "curriculum_code" TEXT NOT NULL,
    "level_code" TEXT NOT NULL,
    "track_code" TEXT,
    "source" "ExamSource" NOT NULL DEFAULT 'TEXT',
    "raw_text" TEXT NOT NULL,
    "engine_version" INTEGER NOT NULL,
    "answers_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_papers_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "exam_papers_title_chk" CHECK (char_length("title") BETWEEN 1 AND 120),
    CONSTRAINT "exam_papers_text_chk" CHECK (char_length("raw_text") BETWEEN 1 AND 40000),
    CONSTRAINT "exam_papers_lang_chk" CHECK ("lang" IN ('fr', 'en'))
);

CREATE TABLE "exam_questions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "paper_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "exercise_index" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "statement" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "points" DECIMAL(5,2),
    "skill" TEXT,
    "confidence" "ExamConfidence" NOT NULL DEFAULT 'UNKNOWN',
    "candidates" JSONB NOT NULL DEFAULT '[]',
    "solution" JSONB,
    "understood_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_questions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "exam_questions_position_chk" CHECK ("position" BETWEEN 0 AND 199),
    CONSTRAINT "exam_questions_points_chk" CHECK ("points" IS NULL OR "points" >= 0),
    CONSTRAINT "exam_questions_size_chk" CHECK (char_length("body") <= 8000 AND char_length("statement") <= 20000)
);

CREATE TABLE "exam_mocks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "paper_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "items" JSONB NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "score" DECIMAL(4,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_mocks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "exam_mocks_items_chk" CHECK (jsonb_typeof("items") = 'array'),
    CONSTRAINT "exam_mocks_score_chk" CHECK ("score" IS NULL OR "score" BETWEEN 0 AND 20),
    CONSTRAINT "exam_mocks_duration_chk" CHECK ("duration_minutes" BETWEEN 5 AND 300)
);

CREATE TABLE "exam_question_reports" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID,
    "question_id" UUID,
    "subject_code" TEXT NOT NULL,
    "level_code" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "statement" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "skill" TEXT,
    "given_answer" TEXT,
    "comment" TEXT,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exam_question_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "exam_question_reports_comment_chk" CHECK ("comment" IS NULL OR char_length("comment") <= 500)
);

CREATE UNIQUE INDEX "exam_papers_id_student_id_key" ON "exam_papers"("id", "student_id");
CREATE INDEX "exam_papers_student_id_created_at_idx" ON "exam_papers"("student_id", "created_at");
CREATE UNIQUE INDEX "exam_questions_paper_id_position_key" ON "exam_questions"("paper_id", "position");
CREATE INDEX "exam_questions_paper_id_student_id_idx" ON "exam_questions"("paper_id", "student_id");
CREATE INDEX "exam_questions_student_id_skill_idx" ON "exam_questions"("student_id", "skill");
CREATE INDEX "exam_mocks_paper_id_student_id_idx" ON "exam_mocks"("paper_id", "student_id");
CREATE INDEX "exam_mocks_student_id_created_at_idx" ON "exam_mocks"("student_id", "created_at");
CREATE INDEX "exam_question_reports_student_id_idx" ON "exam_question_reports"("student_id");
CREATE INDEX "exam_question_reports_question_id_idx" ON "exam_question_reports"("question_id");
CREATE INDEX "exam_question_reports_resolved_at_created_at_idx" ON "exam_question_reports"("resolved_at", "created_at");

ALTER TABLE "exam_papers" ADD CONSTRAINT "exam_papers_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
-- La clé porte aussi l'élève : une question ne peut pas se rattacher à l'épreuve d'un autre.
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_paper_id_student_id_fkey" FOREIGN KEY ("paper_id", "student_id") REFERENCES "exam_papers"("id", "student_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exam_mocks" ADD CONSTRAINT "exam_mocks_paper_id_student_id_fkey" FOREIGN KEY ("paper_id", "student_id") REFERENCES "exam_papers"("id", "student_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "exam_question_reports" ADD CONSTRAINT "exam_question_reports_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "exam_question_reports" ADD CONSTRAINT "exam_question_reports_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "exam_questions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['exam_papers', 'exam_questions', 'exam_mocks', 'exam_question_reports'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
  END LOOP;
  -- ── Épreuve privée : l'élève seul, ni parent, ni enseignant, ni administrateur ──
  FOREACH t IN ARRAY ARRAY['exam_papers', 'exam_questions', 'exam_mocks'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (student_id = auth.uid())', t || '_select', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (student_id = auth.uid())', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (student_id = auth.uid()) WITH CHECK (student_id = auth.uid())', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (student_id = auth.uid())', t || '_delete', t);
  END LOOP;
END $$;

-- ── Signalement : l'élève l'envoie pour lui-même, l'administration le lit et le traite ──
CREATE POLICY exam_question_reports_select ON exam_question_reports FOR SELECT TO authenticated USING (student_id = auth.uid() OR app.is_admin());
CREATE POLICY exam_question_reports_insert ON exam_question_reports FOR INSERT TO authenticated WITH CHECK (
  student_id = auth.uid() AND resolved_at IS NULL
  AND EXISTS (SELECT 1 FROM exam_questions q WHERE q.id = question_id AND q.student_id = auth.uid()));
CREATE POLICY exam_question_reports_update ON exam_question_reports FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY exam_question_reports_delete ON exam_question_reports FOR DELETE TO authenticated USING (student_id = auth.uid() OR app.is_admin());
