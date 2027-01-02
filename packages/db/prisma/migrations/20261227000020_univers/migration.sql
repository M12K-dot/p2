-- Univers de jeu : fiches des univers et des modes, règles versionnées, parties à plusieurs,
-- sièges, manches jouées, avancée de l'élève dans chaque univers.
-- Les secrets d'une partie (rôles, missions, graines des guerriers) vivent à part, dans
-- match_states, que seul le serveur lit : la RLS protège des lignes, pas des colonnes.

CREATE TYPE "MatchAccess" AS ENUM ('SOLO', 'LEVEL', 'CODE', 'CLASS');

CREATE TYPE "MatchStatus" AS ENUM ('LOBBY', 'PLAYING', 'FINISHED', 'CANCELLED');

CREATE TABLE "universes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_en" TEXT,
    "order" INTEGER NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "play_modes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "universe_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_en" TEXT,
    "families" TEXT[],
    "rule" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "play_modes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "play_mode_versions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "mode_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "rules" JSONB NOT NULL,
    "rewards" JSONB NOT NULL DEFAULT '{}',
    "note" TEXT,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "play_mode_versions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "matches" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "mode_id" UUID NOT NULL,
    "mode_version" INTEGER NOT NULL,
    "host_user_id" UUID,
    "access" "MatchAccess" NOT NULL,
    "code" TEXT,
    "academic_level_id" UUID,
    "class_id" UUID,
    "rival_class_id" UUID,
    "status" "MatchStatus" NOT NULL DEFAULT 'LOBBY',
    "basket" JSONB NOT NULL,
    "config" JSONB NOT NULL,
    "seed" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "turn" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMPTZ(6),
    "turn_ends_at" TIMESTAMPTZ(6),
    "started_at" TIMESTAMPTZ(6),
    "finished_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "match_states" (
    "match_id" UUID NOT NULL,
    "state" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_states_pkey" PRIMARY KEY ("match_id")
);

CREATE TABLE "match_seats" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "match_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "student_id" UUID,
    "fighter_seed" INTEGER NOT NULL,
    "team" INTEGER NOT NULL DEFAULT 0,
    "last_seen_at" TIMESTAMPTZ(6),
    "left_at" TIMESTAMPTZ(6),
    "won" BOOLEAN,
    "rank" INTEGER,
    "score" INTEGER,
    "stars" INTEGER,
    "rewarded_at" TIMESTAMPTZ(6),
    "xp" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_seats_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "match_turns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "match_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "turn" INTEGER NOT NULL,
    "choice" JSONB NOT NULL,
    "question" JSONB,
    "answered_at" TIMESTAMPTZ(6),
    "score" DECIMAL(5,4),
    "strength" DECIMAL(5,4),
    "correct" BOOLEAN,
    "hints_used" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_turns_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "universe_progress" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "items" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "best" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_progress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "universes_code_key" ON "universes"("code");

CREATE UNIQUE INDEX "play_modes_universe_id_code_key" ON "play_modes"("universe_id", "code");

CREATE INDEX "play_mode_versions_created_by_user_id_idx" ON "play_mode_versions"("created_by_user_id");

CREATE UNIQUE INDEX "play_mode_versions_mode_id_version_key" ON "play_mode_versions"("mode_id", "version");

CREATE UNIQUE INDEX "matches_code_key" ON "matches"("code");

CREATE INDEX "matches_mode_id_idx" ON "matches"("mode_id");

CREATE INDEX "matches_host_user_id_idx" ON "matches"("host_user_id");

CREATE INDEX "matches_academic_level_id_status_idx" ON "matches"("academic_level_id", "status");

CREATE INDEX "matches_class_id_status_idx" ON "matches"("class_id", "status");

CREATE INDEX "matches_rival_class_id_idx" ON "matches"("rival_class_id");

CREATE INDEX "match_seats_student_id_created_at_idx" ON "match_seats"("student_id", "created_at");

CREATE UNIQUE INDEX "match_seats_match_id_position_key" ON "match_seats"("match_id", "position");

CREATE UNIQUE INDEX "match_seats_match_id_student_id_key" ON "match_seats"("match_id", "student_id");

CREATE INDEX "match_turns_match_id_turn_idx" ON "match_turns"("match_id", "turn");

CREATE INDEX "match_turns_student_id_idx" ON "match_turns"("student_id");

CREATE UNIQUE INDEX "match_turns_seat_id_turn_key" ON "match_turns"("seat_id", "turn");

CREATE INDEX "universe_progress_universe_id_idx" ON "universe_progress"("universe_id");

CREATE UNIQUE INDEX "universe_progress_student_id_universe_id_key" ON "universe_progress"("student_id", "universe_id");

ALTER TABLE "play_modes" ADD CONSTRAINT "play_modes_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "play_mode_versions" ADD CONSTRAINT "play_mode_versions_mode_id_fkey" FOREIGN KEY ("mode_id") REFERENCES "play_modes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "play_mode_versions" ADD CONSTRAINT "play_mode_versions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "matches" ADD CONSTRAINT "matches_mode_id_fkey" FOREIGN KEY ("mode_id") REFERENCES "play_modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "matches" ADD CONSTRAINT "matches_host_user_id_fkey" FOREIGN KEY ("host_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "matches" ADD CONSTRAINT "matches_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "matches" ADD CONSTRAINT "matches_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "matches" ADD CONSTRAINT "matches_rival_class_id_fkey" FOREIGN KEY ("rival_class_id") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "match_states" ADD CONSTRAINT "match_states_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "match_seats" ADD CONSTRAINT "match_seats_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "match_seats" ADD CONSTRAINT "match_seats_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "match_turns" ADD CONSTRAINT "match_turns_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "match_turns" ADD CONSTRAINT "match_turns_seat_id_fkey" FOREIGN KEY ("seat_id") REFERENCES "match_seats"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "match_turns" ADD CONSTRAINT "match_turns_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_progress" ADD CONSTRAINT "universe_progress_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_progress" ADD CONSTRAINT "universe_progress_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "play_modes" ADD CONSTRAINT "play_modes_version_chk" CHECK ("version" >= 1);
ALTER TABLE "play_mode_versions" ADD CONSTRAINT "play_mode_versions_version_chk" CHECK ("version" >= 1);
ALTER TABLE "matches" ADD CONSTRAINT "matches_values_chk" CHECK ("seed" > 0 AND "version" >= 1 AND "turn" >= 0 AND ("code" IS NULL OR "code" ~ '^[A-Z2-9]{6}$'));
ALTER TABLE "matches" ADD CONSTRAINT "matches_class_chk" CHECK (("access" = 'CLASS') OR ("class_id" IS NULL AND "rival_class_id" IS NULL));
ALTER TABLE "match_seats" ADD CONSTRAINT "match_seats_values_chk" CHECK ("position" >= 0 AND "team" IN (0, 1) AND "fighter_seed" > 0 AND ("rank" IS NULL OR "rank" >= 1) AND ("stars" IS NULL OR "stars" BETWEEN 0 AND 3));
ALTER TABLE "match_turns" ADD CONSTRAINT "match_turns_values_chk" CHECK ("turn" >= 1 AND "hints_used" >= 0 AND ("score" IS NULL OR "score" BETWEEN 0 AND 1) AND ("strength" IS NULL OR "strength" BETWEEN 0 AND 1));
ALTER TABLE "universe_progress" ADD CONSTRAINT "universe_progress_points_chk" CHECK ("points" >= 0);

-- ── Droits ──
CREATE OR REPLACE FUNCTION app.hosts_match(m uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM matches x WHERE x.id = m AND (x.host_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM classes c WHERE c.id IN (x.class_id, x.rival_class_id) AND c.teacher_id = auth.uid())));
$$;
-- Un élève voit les parties où il a un siège, celles de sa classe, et celles ouvertes à son niveau tant qu'elles attendent du monde.
CREATE OR REPLACE FUNCTION app.sees_match(m uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT app.hosts_match(m)
      OR EXISTS (SELECT 1 FROM match_seats s WHERE s.match_id = m AND s.student_id = auth.uid())
      OR EXISTS (SELECT 1 FROM matches x JOIN class_memberships k ON k.class_id IN (x.class_id, x.rival_class_id) WHERE x.id = m AND x.access = 'CLASS' AND k.student_id = auth.uid() AND k.status = 'ACTIVE')
      OR EXISTS (SELECT 1 FROM matches x JOIN students s ON s.academic_level_id = x.academic_level_id WHERE x.id = m AND x.access = 'LEVEL' AND x.status = 'LOBBY' AND s.user_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION app.hosts_match(uuid), app.sees_match(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.hosts_match(uuid), app.sees_match(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['universes', 'play_modes', 'play_mode_versions', 'matches', 'match_states', 'match_seats', 'match_turns', 'universe_progress'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
    -- Le serveur arbitre : aucune écriture directe, sauf administration.
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t || '_delete', t);
  END LOOP;
END $$;
CREATE POLICY universes_select ON universes FOR SELECT TO authenticated USING (app.is_admin() OR status = 'PUBLISHED');
CREATE POLICY play_modes_select ON play_modes FOR SELECT TO authenticated USING (app.is_admin() OR status = 'PUBLISHED');
CREATE POLICY play_mode_versions_select ON play_mode_versions FOR SELECT TO authenticated USING (app.is_admin());
CREATE POLICY matches_select ON matches FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_match(id));
-- Rôles et missions des autres : personne, pas même l'enseignant qui a ouvert la partie.
CREATE POLICY match_states_select ON match_states FOR SELECT TO authenticated USING (app.is_admin());
CREATE POLICY match_seats_select ON match_seats FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_match(match_id));
CREATE POLICY match_turns_select ON match_turns FOR SELECT TO authenticated USING (student_id = auth.uid() OR app.is_admin() OR (app.hosts_match(match_id) AND app.teaches_student(student_id)));
CREATE POLICY universe_progress_select ON universe_progress FOR SELECT TO authenticated USING (app.can_view_student(student_id));
