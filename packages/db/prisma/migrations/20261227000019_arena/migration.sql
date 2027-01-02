-- Tournois par classe : une arène, des assauts, un dernier debout.
-- Le nom et le visage montrés aux autres élèves viennent de students.fighter_seed :
-- jamais le prénom. Le défaut est tiré ligne par ligne, y compris pour les élèves déjà inscrits.

CREATE TYPE "TournamentKind" AS ENUM ('QUICK', 'WEEKLY');

CREATE TYPE "TournamentStatus" AS ENUM ('ENROLLING', 'FIGHTING', 'FINISHED', 'CANCELLED');

ALTER TABLE "students" ADD COLUMN     "fighter_seed" INTEGER NOT NULL DEFAULT ((floor((random() * (2147483645)::double precision)) + (1)::double precision))::integer;

CREATE TABLE "arena_tournaments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "academic_level_id" UUID NOT NULL,
    "kind" "TournamentKind" NOT NULL,
    "period_key" TEXT,
    "status" "TournamentStatus" NOT NULL DEFAULT 'ENROLLING',
    "seed" INTEGER NOT NULL,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "rounds" INTEGER NOT NULL,
    "round" INTEGER NOT NULL DEFAULT 0,
    "round_ends_at" TIMESTAMPTZ(6),
    "size" INTEGER NOT NULL DEFAULT 0,
    "finished_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "arena_tournaments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "arena_fighters" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tournament_id" UUID NOT NULL,
    "student_id" UUID,
    "fighter_seed" INTEGER NOT NULL,
    "bot_level" TEXT,
    "bot_skill" DOUBLE PRECISION,
    "power" INTEGER NOT NULL DEFAULT 0,
    "combo" INTEGER NOT NULL DEFAULT 0,
    "round_powers" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "out_round" INTEGER,
    "rank" INTEGER,
    "rewarded_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "arena_fighters_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "arena_assaults" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "fighter_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "round" INTEGER NOT NULL,
    "state" JSONB NOT NULL,
    "power" INTEGER NOT NULL DEFAULT 0,
    "ended_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "arena_assaults_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "arena_tournaments_academic_level_id_status_idx" ON "arena_tournaments"("academic_level_id", "status");

CREATE UNIQUE INDEX "arena_tournaments_academic_level_id_kind_period_key_key" ON "arena_tournaments"("academic_level_id", "kind", "period_key");

CREATE INDEX "arena_fighters_student_id_rank_idx" ON "arena_fighters"("student_id", "rank");

CREATE UNIQUE INDEX "arena_fighters_tournament_id_student_id_key" ON "arena_fighters"("tournament_id", "student_id");

CREATE INDEX "arena_assaults_student_id_idx" ON "arena_assaults"("student_id");

CREATE UNIQUE INDEX "arena_assaults_fighter_id_round_key" ON "arena_assaults"("fighter_id", "round");

ALTER TABLE "arena_tournaments" ADD CONSTRAINT "arena_tournaments_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "arena_fighters" ADD CONSTRAINT "arena_fighters_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "arena_tournaments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "arena_fighters" ADD CONSTRAINT "arena_fighters_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "arena_assaults" ADD CONSTRAINT "arena_assaults_fighter_id_fkey" FOREIGN KEY ("fighter_id") REFERENCES "arena_fighters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "arena_assaults" ADD CONSTRAINT "arena_assaults_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "students" ADD CONSTRAINT "students_fighter_seed_chk" CHECK ("fighter_seed" > 0);
ALTER TABLE "arena_tournaments" ADD CONSTRAINT "arena_tournaments_rounds_chk" CHECK ("rounds" BETWEEN 1 AND 10 AND "round" BETWEEN 0 AND "rounds" AND "size" >= 0 AND "seed" > 0);
ALTER TABLE "arena_tournaments" ADD CONSTRAINT "arena_tournaments_period_chk" CHECK (("kind" = 'WEEKLY') = ("period_key" IS NOT NULL));
ALTER TABLE "arena_fighters" ADD CONSTRAINT "arena_fighters_bot_chk" CHECK (("student_id" IS NULL) = ("bot_level" IS NOT NULL) AND ("bot_level" IS NULL) = ("bot_skill" IS NULL));
ALTER TABLE "arena_fighters" ADD CONSTRAINT "arena_fighters_level_chk" CHECK ("bot_level" IS NULL OR ("bot_level" IN ('MOYEN', 'FORT', 'TRES_FORT') AND "bot_skill" BETWEEN 0 AND 1));
ALTER TABLE "arena_fighters" ADD CONSTRAINT "arena_fighters_values_chk" CHECK ("power" >= 0 AND "combo" >= 0 AND ("rank" IS NULL OR "rank" >= 1));
ALTER TABLE "arena_assaults" ADD CONSTRAINT "arena_assaults_values_chk" CHECK ("round" >= 1 AND "power" >= 0);

-- ── Droits : un élève voit les tournois de sa classe et ceux où il a combattu ──
CREATE OR REPLACE FUNCTION app.sees_tournament(t uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM arena_tournaments a JOIN students s ON s.academic_level_id = a.academic_level_id WHERE a.id = t AND s.user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM arena_fighters f WHERE f.tournament_id = t AND f.student_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION app.sees_tournament(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.sees_tournament(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['arena_tournaments', 'arena_fighters', 'arena_assaults'] LOOP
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
CREATE POLICY arena_tournaments_select ON arena_tournaments FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_tournament(id));
CREATE POLICY arena_fighters_select ON arena_fighters FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_tournament(tournament_id));
-- Les questions et les réponses d'un assaut : l'élève seul.
CREATE POLICY arena_assaults_select ON arena_assaults FOR SELECT TO authenticated USING (student_id = auth.uid());

-- ── Badges des tournois (les mêmes que le seed, qui ne les recrée pas) ──
INSERT INTO badges (code, name, description, icon_key, is_trophy, tier, criteria) VALUES
  ('TOURNOI_1', 'Dernier debout', 'Gagne un tournoi dans l''arène.', 'arene', false, 1, '{"type": "tournaments_won", "count": 1}'),
  ('TOURNOI_10', 'Légende de l''arène', 'Gagne 10 tournois.', 'arene', true, 3, '{"type": "tournaments_won", "count": 10}'),
  ('TROPHEE_SUPREME', 'Champion suprême', 'Gagne le grand tournoi de la semaine de ta classe.', 'arene', true, 3, '{"type": "tournaments_won", "count": 1, "weekly": true}')
ON CONFLICT (code) DO NOTHING;
