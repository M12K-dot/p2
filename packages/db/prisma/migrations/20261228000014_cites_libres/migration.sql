-- Les Cités Libres (univers 14) : un monde qui dure. Une ligne par monde, les élèves qui y vivent,
-- leurs bulletins de la semaine, et ce que chaque partie finie y a laissé. Aucune table existante n'est touchée.
-- L'état d'un monde contient sa graine : seul le serveur le lit, comme match_states.

CREATE TABLE "free_worlds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_level_id" UUID,
    "class_id" UUID,
    "number" INTEGER NOT NULL DEFAULT 1,
    "seed" INTEGER NOT NULL,
    "week" INTEGER NOT NULL,
    "state" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "free_worlds_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "free_members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "world_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "city" INTEGER NOT NULL,
    "founder" BOOLEAN NOT NULL DEFAULT false,
    "job" INTEGER NOT NULL DEFAULT 0,
    "crafts" INTEGER[] DEFAULT ARRAY[0, 0, 0, 0, 0, 0]::INTEGER[],
    "goods" INTEGER[] DEFAULT ARRAY[2, 2, 2, 2]::INTEGER[],
    "moved_week" INTEGER NOT NULL,
    "active_week" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "free_members_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "free_ballots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "world_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "city" INTEGER NOT NULL,
    "week" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "choice" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "free_ballots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "free_deeds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "world_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "match_id" UUID NOT NULL,
    "city" INTEGER NOT NULL,
    "week" INTEGER NOT NULL,
    "mode" TEXT NOT NULL,
    "gifts" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "free_deeds_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "free_worlds_class_id_key" ON "free_worlds"("class_id");

CREATE UNIQUE INDEX "free_worlds_academic_level_id_number_key" ON "free_worlds"("academic_level_id", "number");

CREATE INDEX "free_members_student_id_idx" ON "free_members"("student_id");

CREATE INDEX "free_members_world_id_city_idx" ON "free_members"("world_id", "city");

CREATE UNIQUE INDEX "free_members_world_id_student_id_key" ON "free_members"("world_id", "student_id");

CREATE INDEX "free_ballots_world_id_week_idx" ON "free_ballots"("world_id", "week");

CREATE INDEX "free_ballots_student_id_idx" ON "free_ballots"("student_id");

CREATE UNIQUE INDEX "free_ballots_world_id_student_id_week_topic_key" ON "free_ballots"("world_id", "student_id", "week", "topic");

CREATE INDEX "free_deeds_world_id_week_idx" ON "free_deeds"("world_id", "week");

CREATE INDEX "free_deeds_student_id_created_at_idx" ON "free_deeds"("student_id", "created_at");

CREATE UNIQUE INDEX "free_deeds_match_id_student_id_key" ON "free_deeds"("match_id", "student_id");

ALTER TABLE "free_worlds" ADD CONSTRAINT "free_worlds_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_worlds" ADD CONSTRAINT "free_worlds_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_members" ADD CONSTRAINT "free_members_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "free_worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_members" ADD CONSTRAINT "free_members_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_ballots" ADD CONSTRAINT "free_ballots_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "free_worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_ballots" ADD CONSTRAINT "free_ballots_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_deeds" ADD CONSTRAINT "free_deeds_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "free_worlds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_deeds" ADD CONSTRAINT "free_deeds_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "free_deeds" ADD CONSTRAINT "free_deeds_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Un monde est celui d'un niveau ou celui d'une classe, jamais les deux.
ALTER TABLE "free_worlds" ADD CONSTRAINT "free_worlds_values_chk" CHECK ((("academic_level_id" IS NULL) <> ("class_id" IS NULL)) AND "number" >= 1 AND "seed" > 0 AND "week" >= 0);
ALTER TABLE "free_members" ADD CONSTRAINT "free_members_values_chk" CHECK ("city" BETWEEN 0 AND 5 AND "job" BETWEEN 0 AND 5 AND cardinality("crafts") = 6 AND cardinality("goods") = 4 AND 0 <= ALL("crafts") AND 0 <= ALL("goods"));
ALTER TABLE "free_ballots" ADD CONSTRAINT "free_ballots_values_chk" CHECK ("city" BETWEEN 0 AND 5 AND "choice" >= 0 AND "topic" IN ('loi', 'figure', 'traite', 'defi', 'evenement', 'petition'));
ALTER TABLE "free_deeds" ADD CONSTRAINT "free_deeds_values_chk" CHECK ("city" BETWEEN 0 AND 5);

-- ── Droits : le serveur tient le monde ; personne n'y écrit directement, sauf l'administration ──
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['free_worlds', 'free_members', 'free_ballots', 'free_deeds'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t || '_delete', t);
  END LOOP;
END $$;
CREATE POLICY free_worlds_select ON free_worlds FOR SELECT TO authenticated USING (app.is_admin());
CREATE POLICY free_members_select ON free_members FOR SELECT TO authenticated USING (app.can_view_student(student_id));
-- Un bulletin est secret : ni l'enseignant, ni le parent, ni un camarade ne le lit.
CREATE POLICY free_ballots_select ON free_ballots FOR SELECT TO authenticated USING (student_id = auth.uid());
CREATE POLICY free_deeds_select ON free_deeds FOR SELECT TO authenticated USING (app.can_view_student(student_id));
