-- Programmes (syllabi) : chapitres, éléments, classes et séries visées, sources.
-- CreateTable
CREATE TABLE "content_sources" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "url" TEXT,
    "subject" TEXT,
    "level" TEXT,
    "chapter" TEXT,
    "kind" TEXT NOT NULL,
    "consulted_at" DATE,
    "reliability" TEXT,
    "terms" TEXT,
    "origin" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "curriculum_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "locale" TEXT NOT NULL,
    "level_label" TEXT NOT NULL,
    "exam_codes" TEXT[],
    "official" BOOLEAN NOT NULL,
    "source_status" "SourceStatus" NOT NULL,
    "validation_note" TEXT NOT NULL,
    "mapping_note" TEXT,
    "origin" TEXT NOT NULL,
    "content_hash" TEXT NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'IN_REVIEW',
    "reviewed_by_user_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabus_sources" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "syllabus_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabus_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabus_chapters" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "syllabus_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "order" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabus_chapters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabus_chapter_scopes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chapter_id" UUID NOT NULL,
    "academic_level_id" UUID NOT NULL,
    "track_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabus_chapter_scopes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syllabus_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chapter_id" UUID NOT NULL,
    "order" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "topic_codes" TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syllabus_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "content_sources_code_key" ON "content_sources"("code");

-- CreateIndex
CREATE UNIQUE INDEX "syllabi_code_key" ON "syllabi"("code");

-- CreateIndex
CREATE INDEX "syllabi_curriculum_id_idx" ON "syllabi"("curriculum_id");

-- CreateIndex
CREATE INDEX "syllabi_subject_id_idx" ON "syllabi"("subject_id");

-- CreateIndex
CREATE INDEX "syllabi_status_idx" ON "syllabi"("status");

-- CreateIndex
CREATE INDEX "syllabus_sources_source_id_idx" ON "syllabus_sources"("source_id");

-- CreateIndex
CREATE UNIQUE INDEX "syllabus_sources_syllabus_id_source_id_key" ON "syllabus_sources"("syllabus_id", "source_id");

-- CreateIndex
CREATE INDEX "syllabus_chapters_subject_id_idx" ON "syllabus_chapters"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "syllabus_chapters_syllabus_id_order_key" ON "syllabus_chapters"("syllabus_id", "order");

-- CreateIndex
CREATE INDEX "syllabus_chapter_scopes_chapter_id_idx" ON "syllabus_chapter_scopes"("chapter_id");

-- CreateIndex
CREATE INDEX "syllabus_chapter_scopes_academic_level_id_idx" ON "syllabus_chapter_scopes"("academic_level_id");

-- CreateIndex
CREATE INDEX "syllabus_chapter_scopes_track_id_idx" ON "syllabus_chapter_scopes"("track_id");

-- CreateIndex
CREATE UNIQUE INDEX "syllabus_items_code_key" ON "syllabus_items"("code");

-- CreateIndex
CREATE UNIQUE INDEX "syllabus_items_chapter_id_order_key" ON "syllabus_items"("chapter_id", "order");

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_curriculum_id_fkey" FOREIGN KEY ("curriculum_id") REFERENCES "curricula"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabi" ADD CONSTRAINT "syllabi_reviewed_by_user_id_fkey" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_sources" ADD CONSTRAINT "syllabus_sources_syllabus_id_fkey" FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_sources" ADD CONSTRAINT "syllabus_sources_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "content_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapters" ADD CONSTRAINT "syllabus_chapters_syllabus_id_fkey" FOREIGN KEY ("syllabus_id") REFERENCES "syllabi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapters" ADD CONSTRAINT "syllabus_chapters_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapter_scopes" ADD CONSTRAINT "syllabus_chapter_scopes_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "syllabus_chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapter_scopes" ADD CONSTRAINT "syllabus_chapter_scopes_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_chapter_scopes" ADD CONSTRAINT "syllabus_chapter_scopes_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syllabus_items" ADD CONSTRAINT "syllabus_items_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "syllabus_chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Un chapitre de programme ne vise qu'une fois la même classe et série
-- (série nulle = toute la classe).
CREATE UNIQUE INDEX "syllabus_chapter_scopes_unique" ON "syllabus_chapter_scopes" ("chapter_id", "academic_level_id", "track_id") NULLS NOT DISTINCT;

-- La série visée doit être ouverte dans la classe visée.
CREATE OR REPLACE FUNCTION app.syllabus_scope_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.track_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM level_tracks lt WHERE lt.academic_level_id = NEW.academic_level_id AND lt.track_id = NEW.track_id
  ) THEN
    RAISE EXCEPTION 'Série non ouverte dans cette classe' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER syllabus_chapter_scopes_guard BEFORE INSERT OR UPDATE ON syllabus_chapter_scopes
  FOR EACH ROW EXECUTE FUNCTION app.syllabus_scope_guard();

-- Publication d'un programme : seulement avec l'approbation d'un relecteur
-- (rôle REVIEWER) enregistrée sur la ligne. Un programme publié dont le
-- contenu change repasse en relecture et perd son approbation.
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
      SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = NEW.reviewed_by_user_id AND r.code = 'REVIEWER'
    ) THEN
      RAISE EXCEPTION 'Programme non publiable : aucune approbation d''un relecteur'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER syllabi_publish_guard BEFORE INSERT OR UPDATE ON syllabi
  FOR EACH ROW EXECUTE FUNCTION app.syllabus_publish_guard();

-- ── RLS, updated_at, privilèges ──
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['content_sources','syllabi','syllabus_sources','syllabus_chapters','syllabus_chapter_scopes','syllabus_items'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t||'_delete', t);
  END LOOP;
END $$;

-- Lecture : les sources sont un référentiel (tout utilisateur connecté) ;
-- un programme et son détail ne sont visibles des élèves, parents et
-- enseignants qu'une fois publiés ; l'administration et les relecteurs
-- voient aussi ce qui est en relecture.
CREATE OR REPLACE FUNCTION app.can_read_syllabus(sid uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM syllabi s WHERE s.id = sid AND s.status = 'PUBLISHED')
      OR app.is_admin() OR app.has_role('REVIEWER');
$$;
CREATE POLICY content_sources_select ON content_sources FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY syllabi_select ON syllabi FOR SELECT TO authenticated USING (status = 'PUBLISHED' OR app.is_admin() OR app.has_role('REVIEWER'));
CREATE POLICY syllabus_sources_select ON syllabus_sources FOR SELECT TO authenticated USING (app.can_read_syllabus(syllabus_id));
CREATE POLICY syllabus_chapters_select ON syllabus_chapters FOR SELECT TO authenticated USING (app.can_read_syllabus(syllabus_id));
CREATE POLICY syllabus_chapter_scopes_select ON syllabus_chapter_scopes FOR SELECT TO authenticated USING (
  app.can_read_syllabus((SELECT c.syllabus_id FROM syllabus_chapters c WHERE c.id = chapter_id)));
CREATE POLICY syllabus_items_select ON syllabus_items FOR SELECT TO authenticated USING (
  app.can_read_syllabus((SELECT c.syllabus_id FROM syllabus_chapters c WHERE c.id = chapter_id)));
