-- ════════════════════════════════════════════════════════════════════════
-- P2 — Socle multi-programmes (lot 4) : programmes francophone et anglophone,
-- séries/filières, carte des matières, séries visées par chapitre, relecture
-- pédagogique obligatoire avant publication. Migration additive : aucune
-- colonne ni table existante n'est supprimée ou modifiée de façon destructive.
-- ════════════════════════════════════════════════════════════════════════

-- CreateEnum
CREATE TYPE "Subsystem" AS ENUM ('FRANCOPHONE', 'ANGLOPHONE');

-- CreateEnum
CREATE TYPE "EducationBranch" AS ENUM ('GENERAL', 'TECHNICAL');

-- CreateEnum
CREATE TYPE "SchoolCycle" AS ENUM ('PRIMARY', 'LOWER_SECONDARY', 'UPPER_SECONDARY');

-- CreateEnum
CREATE TYPE "TrackKind" AS ENUM ('SERIES', 'STREAM');

-- CreateEnum
CREATE TYPE "SourceStatus" AS ENUM ('VERIFIED', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "ReviewDecision" AS ENUM ('APPROVED', 'CHANGES_REQUESTED');

-- AlterTable
ALTER TABLE "academic_levels" ADD COLUMN     "cycle" "SchoolCycle",
ADD COLUMN     "exam_code" TEXT;

-- AlterTable
ALTER TABLE "chapters" ADD COLUMN     "author_user_id" UUID;

-- AlterTable
ALTER TABLE "classes" ADD COLUMN     "track_id" UUID;

-- AlterTable
ALTER TABLE "curricula" ADD COLUMN     "branch" "EducationBranch" NOT NULL DEFAULT 'GENERAL',
ADD COLUMN     "subsystem" "Subsystem";

-- AlterTable
ALTER TABLE "students" ADD COLUMN     "track_id" UUID;

-- AlterTable
ALTER TABLE "subjects" ADD COLUMN     "name_en" TEXT;

-- CreateTable
CREATE TABLE "tracks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "curriculum_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "TrackKind" NOT NULL,
    "description" TEXT,
    "order" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "level_tracks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_level_id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "source_ref" TEXT NOT NULL,
    "source_status" "SourceStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "level_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subject_offerings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_level_id" UUID NOT NULL,
    "track_id" UUID,
    "subject_id" UUID NOT NULL,
    "source_ref" TEXT NOT NULL,
    "source_status" "SourceStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subject_offerings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chapter_tracks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chapter_id" UUID NOT NULL,
    "track_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chapter_tracks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chapter_id" UUID NOT NULL,
    "chapter_version" INTEGER NOT NULL,
    "reviewer_user_id" UUID NOT NULL,
    "decision" "ReviewDecision" NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tracks_curriculum_id_code_key" ON "tracks"("curriculum_id", "code");

-- CreateIndex
CREATE INDEX "level_tracks_track_id_idx" ON "level_tracks"("track_id");

-- CreateIndex
CREATE UNIQUE INDEX "level_tracks_academic_level_id_track_id_key" ON "level_tracks"("academic_level_id", "track_id");

-- CreateIndex
CREATE INDEX "subject_offerings_academic_level_id_idx" ON "subject_offerings"("academic_level_id");

-- CreateIndex
CREATE INDEX "subject_offerings_track_id_idx" ON "subject_offerings"("track_id");

-- CreateIndex
CREATE INDEX "subject_offerings_subject_id_idx" ON "subject_offerings"("subject_id");

-- CreateIndex
CREATE INDEX "chapter_tracks_track_id_idx" ON "chapter_tracks"("track_id");

-- CreateIndex
CREATE UNIQUE INDEX "chapter_tracks_chapter_id_track_id_key" ON "chapter_tracks"("chapter_id", "track_id");

-- CreateIndex
CREATE INDEX "content_reviews_chapter_id_chapter_version_idx" ON "content_reviews"("chapter_id", "chapter_version");

-- CreateIndex
CREATE INDEX "content_reviews_reviewer_user_id_idx" ON "content_reviews"("reviewer_user_id");

-- CreateIndex
CREATE INDEX "classes_track_id_idx" ON "classes"("track_id");

-- CreateIndex
CREATE INDEX "students_track_id_idx" ON "students"("track_id");

-- AddForeignKey
ALTER TABLE "students" ADD CONSTRAINT "students_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classes" ADD CONSTRAINT "classes_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tracks" ADD CONSTRAINT "tracks_curriculum_id_fkey" FOREIGN KEY ("curriculum_id") REFERENCES "curricula"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_tracks" ADD CONSTRAINT "level_tracks_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "level_tracks" ADD CONSTRAINT "level_tracks_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_offerings" ADD CONSTRAINT "subject_offerings_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_offerings" ADD CONSTRAINT "subject_offerings_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_offerings" ADD CONSTRAINT "subject_offerings_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapters" ADD CONSTRAINT "chapters_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_tracks" ADD CONSTRAINT "chapter_tracks_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chapter_tracks" ADD CONSTRAINT "chapter_tracks_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_reviews" ADD CONSTRAINT "content_reviews_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_reviews" ADD CONSTRAINT "content_reviews_reviewer_user_id_fkey" FOREIGN KEY ("reviewer_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Une matière n'apparaît qu'une fois par (classe, série) ; série nulle = toute
-- la classe. NULLS NOT DISTINCT : PostgreSQL 15+ (Supabase : 15+).
CREATE UNIQUE INDEX "subject_offerings_level_track_subject_key"
  ON "subject_offerings" ("academic_level_id", "track_id", "subject_id") NULLS NOT DISTINCT;
CREATE INDEX "chapters_author_user_id_idx" ON "chapters" ("author_user_id");

-- ── Cohérence série ↔ classe (élèves, classes) ──
-- Une série choisie doit être ouverte dans la classe (level_tracks).
CREATE OR REPLACE FUNCTION app.check_track_matches_level() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.track_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM level_tracks lt WHERE lt.academic_level_id = NEW.academic_level_id AND lt.track_id = NEW.track_id
  ) THEN
    RAISE EXCEPTION 'La série % n''est pas ouverte dans la classe %', NEW.track_id, NEW.academic_level_id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER students_track_matches_level BEFORE INSERT OR UPDATE OF track_id, academic_level_id ON students
  FOR EACH ROW EXECUTE FUNCTION app.check_track_matches_level();
CREATE TRIGGER classes_track_matches_level BEFORE INSERT OR UPDATE OF track_id, academic_level_id ON classes
  FOR EACH ROW EXECUTE FUNCTION app.check_track_matches_level();

-- Une série visée par un chapitre doit appartenir au programme du chapitre.
CREATE OR REPLACE FUNCTION app.check_chapter_track() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM chapters c JOIN level_tracks lt ON lt.academic_level_id = c.academic_level_id
    WHERE c.id = NEW.chapter_id AND lt.track_id = NEW.track_id
  ) THEN
    RAISE EXCEPTION 'La série % n''est pas ouverte dans la classe du chapitre', NEW.track_id USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER chapter_tracks_check BEFORE INSERT OR UPDATE ON chapter_tracks
  FOR EACH ROW EXECUTE FUNCTION app.check_chapter_track();

-- ── Relecture pédagogique ──
-- Un avis ne peut venir que d'un relecteur (rôle REVIEWER) qui n'est pas
-- l'auteur du chapitre, et porte sur la version courante.
CREATE OR REPLACE FUNCTION app.check_content_review() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE ch record;
BEGIN
  SELECT author_user_id, version INTO ch FROM chapters WHERE id = NEW.chapter_id;
  IF NOT EXISTS (
    SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
    WHERE ur.user_id = NEW.reviewer_user_id AND r.code = 'REVIEWER'
  ) THEN
    RAISE EXCEPTION 'Seul un relecteur peut donner un avis' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF ch.author_user_id IS NOT NULL AND ch.author_user_id = NEW.reviewer_user_id THEN
    RAISE EXCEPTION 'L''auteur ne peut pas relire son propre chapitre' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NEW.chapter_version <> ch.version THEN
    RAISE EXCEPTION 'L''avis doit porter sur la version courante (%)', ch.version USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER content_reviews_check BEFORE INSERT ON content_reviews
  FOR EACH ROW EXECUTE FUNCTION app.check_content_review();
-- Les avis sont une trace : ni modifiés ni supprimés.
CREATE OR REPLACE FUNCTION app.content_reviews_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'content_reviews est en ajout seul';
END $$;
CREATE TRIGGER content_reviews_no_update BEFORE UPDATE OR DELETE ON content_reviews
  FOR EACH ROW EXECUTE FUNCTION app.content_reviews_immutable();

-- Publication impossible sans approbation de la version publiée par un
-- relecteur autre que l'auteur. S'applique aussi au client système : aucune
-- voie de contournement côté application. Les chapitres déjà publiés avant
-- cette migration ne sont pas touchés (le trigger ne joue qu'au passage à
-- PUBLISHED ou au changement de version d'un chapitre publié).
CREATE OR REPLACE FUNCTION app.chapter_publish_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'PUBLISHED' AND (
       TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'PUBLISHED' OR OLD.version IS DISTINCT FROM NEW.version
     ) THEN
    IF TG_OP = 'INSERT' OR NOT EXISTS (
      SELECT 1 FROM content_reviews cr
      JOIN user_roles ur ON ur.user_id = cr.reviewer_user_id
      JOIN roles r ON r.id = ur.role_id AND r.code = 'REVIEWER'
      WHERE cr.chapter_id = NEW.id AND cr.chapter_version = NEW.version AND cr.decision = 'APPROVED'
        AND cr.reviewer_user_id IS DISTINCT FROM NEW.author_user_id
        AND NOT EXISTS (
          SELECT 1 FROM content_reviews later
          WHERE later.chapter_id = cr.chapter_id AND later.chapter_version = cr.chapter_version
            AND later.decision = 'CHANGES_REQUESTED' AND later.created_at > cr.created_at
        )
    ) THEN
      RAISE EXCEPTION 'Publication refusée : la version % n''a pas été approuvée par un relecteur', NEW.version
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER chapters_publish_guard BEFORE INSERT OR UPDATE OF status, version ON chapters
  FOR EACH ROW EXECUTE FUNCTION app.chapter_publish_guard();

-- ── RLS, trigger updated_at, privilèges sur les nouvelles tables ──
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['tracks','level_tracks','subject_offerings','chapter_tracks','content_reviews'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
  END LOOP;
  -- référentiels : lisibles par tout utilisateur connecté, écrits par l'administration
  FOREACH t IN ARRAY ARRAY['tracks','level_tracks','subject_offerings','chapter_tracks'] LOOP
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL)', t||'_select', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t||'_delete', t);
  END LOOP;
  -- contenus non publiés : visibles des relecteurs, pour pouvoir les relire
  FOREACH t IN ARRAY ARRAY['chapters','lessons','exercises','diagnostic_tests','games'] LOOP
    EXECUTE format('DROP POLICY %I ON %I', t||'_select', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (status = ''PUBLISHED'' OR app.is_admin() OR app.has_role(''REVIEWER''))', t||'_select', t);
  END LOOP;
END $$;

-- content_reviews : lu par l'administration, les relecteurs et l'auteur ;
-- écrit par un relecteur en son nom propre ; jamais modifié ni supprimé.
CREATE POLICY content_reviews_select ON content_reviews FOR SELECT TO authenticated USING (
  app.is_admin() OR app.has_role('REVIEWER')
  OR EXISTS (SELECT 1 FROM chapters c WHERE c.id = chapter_id AND c.author_user_id = auth.uid()));
CREATE POLICY content_reviews_insert ON content_reviews FOR INSERT TO authenticated WITH CHECK (
  reviewer_user_id = auth.uid() AND app.has_role('REVIEWER'));
CREATE POLICY content_reviews_update ON content_reviews FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY content_reviews_delete ON content_reviews FOR DELETE TO authenticated USING (false);
