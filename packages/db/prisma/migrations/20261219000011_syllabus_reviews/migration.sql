-- Avis des relecteurs sur les programmes ; la publication exige un avis APPROVED sur le contenu courant.

-- CreateTable
CREATE TABLE "syllabus_reviews" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "syllabus_id" UUID NOT NULL,
    "reviewer_user_id" UUID NOT NULL,
    "decision" "ReviewDecision" NOT NULL,
    "comment" TEXT,
    "content_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabus_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "syllabus_reviews_syllabus_id_created_at_idx" ON "syllabus_reviews"("syllabus_id", "created_at");

-- CreateIndex
CREATE INDEX "syllabus_reviews_reviewer_user_id_idx" ON "syllabus_reviews"("reviewer_user_id");

-- AddForeignKey
ALTER TABLE "syllabus_reviews" ADD CONSTRAINT "syllabus_reviews_syllabus_id_fkey" FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_reviews" ADD CONSTRAINT "syllabus_reviews_reviewer_user_id_fkey" FOREIGN KEY ("reviewer_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Avis : lus par l'administration et les relecteurs ; écrits par un relecteur
-- en son nom propre, sur l'empreinte courante du programme ; jamais modifiés.
CREATE OR REPLACE FUNCTION app.syllabus_review_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
    WHERE ur.user_id = NEW.reviewer_user_id AND r.code = 'REVIEWER'
  ) THEN
    RAISE EXCEPTION 'Seul un relecteur peut donner un avis sur un programme' USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM syllabi s WHERE s.id = NEW.syllabus_id AND s.content_hash = NEW.content_hash) THEN
    RAISE EXCEPTION 'Avis sur une version périmée du programme' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.decision = 'CHANGES_REQUESTED' AND coalesce(btrim(NEW.comment), '') = '' THEN
    RAISE EXCEPTION 'Une demande de modifications doit être commentée' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER syllabus_reviews_guard BEFORE INSERT ON syllabus_reviews FOR EACH ROW EXECUTE FUNCTION app.syllabus_review_guard();

ALTER TABLE public.syllabus_reviews ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER syllabus_reviews_touch_updated_at BEFORE UPDATE ON public.syllabus_reviews FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.syllabus_reviews TO authenticated;
REVOKE ALL ON public.syllabus_reviews FROM anon;
CREATE POLICY syllabus_reviews_select ON syllabus_reviews FOR SELECT TO authenticated USING (app.is_admin() OR app.has_role('REVIEWER'));
CREATE POLICY syllabus_reviews_insert ON syllabus_reviews FOR INSERT TO authenticated WITH CHECK (reviewer_user_id = auth.uid() AND app.has_role('REVIEWER'));
CREATE POLICY syllabus_reviews_update ON syllabus_reviews FOR UPDATE TO authenticated USING (false) WITH CHECK (false);
CREATE POLICY syllabus_reviews_delete ON syllabus_reviews FOR DELETE TO authenticated USING (false);

-- Publication : il faut désormais un avis APPROVED du relecteur enregistré,
-- donné sur le contenu courant.
CREATE OR REPLACE FUNCTION app.syllabus_publish_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.content_hash IS DISTINCT FROM OLD.content_hash THEN
    NEW.status := 'IN_REVIEW';
    NEW.reviewed_by_user_id := NULL;
    NEW.reviewed_at := NULL;
  END IF;
  IF NEW.status = 'PUBLISHED' THEN
    IF NEW.reviewed_by_user_id IS NULL OR NEW.reviewed_at IS NULL OR NOT EXISTS (
      SELECT 1 FROM syllabus_reviews sr
      JOIN user_roles ur ON ur.user_id = sr.reviewer_user_id
      JOIN roles r ON r.id = ur.role_id AND r.code = 'REVIEWER'
      WHERE sr.syllabus_id = NEW.id AND sr.reviewer_user_id = NEW.reviewed_by_user_id
        AND sr.decision = 'APPROVED' AND sr.content_hash = NEW.content_hash
    ) THEN
      RAISE EXCEPTION 'Programme non publiable : aucune approbation d''un relecteur'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END $$;
