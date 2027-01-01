-- La Loi des Barrières, grande campagne : réglages versionnés, campagnes, colonies, inscrits, journal des points.
CREATE TYPE "BarrierFormat" AS ENUM ('AMIS', 'CLASSE', 'INTERCLASSES', 'ETABLISSEMENTS', 'OUVERTE');

CREATE TYPE "BarrierStatus" AS ENUM ('PREPAREE', 'OUVERTE', 'FINIE', 'ANNULEE');

CREATE TABLE "barrier_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "version" INTEGER NOT NULL,
    "rules" JSONB NOT NULL,
    "note" TEXT,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_settings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_campaigns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "format" "BarrierFormat" NOT NULL,
    "status" "BarrierStatus" NOT NULL DEFAULT 'OUVERTE',
    "host_user_id" UUID,
    "code" TEXT,
    "rules" JSONB NOT NULL,
    "setting_version" INTEGER NOT NULL,
    "basket" JSONB NOT NULL,
    "seed" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "entry_ends_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "day" INTEGER NOT NULL DEFAULT 0,
    "boss_life" INTEGER,
    "boss_max" INTEGER,
    "finished_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_campaigns_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_scopes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "class_id" UUID,
    "academic_level_id" UUID,
    "school_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_scopes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_colonies" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "code" TEXT NOT NULL,
    "difficulty" INTEGER NOT NULL,
    "threshold" INTEGER NOT NULL DEFAULT 0,
    "subjects" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "closed_until" TIMESTAMPTZ(6),
    "has_shard" BOOLEAN NOT NULL DEFAULT true,
    "marks" JSONB NOT NULL DEFAULT '{}',
    "held_by" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_colonies_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_participants" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "student_id" UUID,
    "fighter_seed" INTEGER NOT NULL,
    "skill" DECIMAL(4,3) NOT NULL DEFAULT 0,
    "profile" TEXT NOT NULL,
    "goal" TEXT NOT NULL,
    "goal_done" BOOLEAN NOT NULL DEFAULT false,
    "colony" INTEGER,
    "points" INTEGER NOT NULL DEFAULT 0,
    "spent" INTEGER NOT NULL DEFAULT 0,
    "drive" INTEGER NOT NULL DEFAULT 0,
    "drive_at" TIMESTAMPTZ(6) NOT NULL,
    "captured_until" TIMESTAMPTZ(6),
    "shield_until" TIMESTAMPTZ(6),
    "has_shard" BOOLEAN NOT NULL DEFAULT false,
    "state" TEXT NOT NULL DEFAULT 'ACTIF',
    "counters" JSONB NOT NULL DEFAULT '{}',
    "stats" JSONB NOT NULL DEFAULT '{}',
    "titles" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "blocked" UUID[] DEFAULT ARRAY[]::UUID[],
    "school_id" UUID,
    "class_id" UUID,
    "rank" INTEGER NOT NULL DEFAULT 0,
    "last_played_at" TIMESTAMPTZ(6) NOT NULL,
    "place" INTEGER,
    "won" BOOLEAN NOT NULL DEFAULT false,
    "xp" INTEGER,
    "rewarded_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_participants_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_points" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "participant_id" UUID NOT NULL,
    "day" INTEGER NOT NULL,
    "delta" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "other_id" UUID,
    "balance" INTEGER NOT NULL,
    "seq" SERIAL NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_points_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "barrier_settings_version_key" ON "barrier_settings"("version");

CREATE INDEX "barrier_settings_created_by_user_id_idx" ON "barrier_settings"("created_by_user_id");

CREATE UNIQUE INDEX "barrier_campaigns_code_key" ON "barrier_campaigns"("code");

CREATE INDEX "barrier_campaigns_host_user_id_idx" ON "barrier_campaigns"("host_user_id");

CREATE INDEX "barrier_campaigns_status_ends_at_idx" ON "barrier_campaigns"("status", "ends_at");

CREATE INDEX "barrier_scopes_class_id_idx" ON "barrier_scopes"("class_id");

CREATE INDEX "barrier_scopes_academic_level_id_idx" ON "barrier_scopes"("academic_level_id");

CREATE INDEX "barrier_scopes_school_id_idx" ON "barrier_scopes"("school_id");

CREATE UNIQUE INDEX "barrier_scopes_campaign_id_class_id_key" ON "barrier_scopes"("campaign_id", "class_id");

CREATE UNIQUE INDEX "barrier_scopes_campaign_id_academic_level_id_key" ON "barrier_scopes"("campaign_id", "academic_level_id");

CREATE UNIQUE INDEX "barrier_scopes_campaign_id_school_id_key" ON "barrier_scopes"("campaign_id", "school_id");

CREATE UNIQUE INDEX "barrier_colonies_campaign_id_position_key" ON "barrier_colonies"("campaign_id", "position");

CREATE UNIQUE INDEX "barrier_colonies_campaign_id_code_key" ON "barrier_colonies"("campaign_id", "code");

CREATE INDEX "barrier_participants_campaign_id_points_idx" ON "barrier_participants"("campaign_id", "points");

CREATE INDEX "barrier_participants_student_id_idx" ON "barrier_participants"("student_id");

CREATE INDEX "barrier_participants_school_id_idx" ON "barrier_participants"("school_id");

CREATE INDEX "barrier_participants_class_id_idx" ON "barrier_participants"("class_id");

CREATE UNIQUE INDEX "barrier_participants_campaign_id_student_id_key" ON "barrier_participants"("campaign_id", "student_id");

CREATE INDEX "barrier_points_participant_id_seq_idx" ON "barrier_points"("participant_id", "seq");

CREATE INDEX "barrier_points_campaign_id_day_idx" ON "barrier_points"("campaign_id", "day");

CREATE INDEX "barrier_points_other_id_idx" ON "barrier_points"("other_id");

ALTER TABLE "barrier_settings" ADD CONSTRAINT "barrier_settings_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_campaigns" ADD CONSTRAINT "barrier_campaigns_host_user_id_fkey" FOREIGN KEY ("host_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_scopes" ADD CONSTRAINT "barrier_scopes_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_scopes" ADD CONSTRAINT "barrier_scopes_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_scopes" ADD CONSTRAINT "barrier_scopes_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_scopes" ADD CONSTRAINT "barrier_scopes_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_colonies" ADD CONSTRAINT "barrier_colonies_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_participants" ADD CONSTRAINT "barrier_participants_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_participants" ADD CONSTRAINT "barrier_participants_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_participants" ADD CONSTRAINT "barrier_participants_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_participants" ADD CONSTRAINT "barrier_participants_class_id_fkey" FOREIGN KEY ("class_id") REFERENCES "classes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_points" ADD CONSTRAINT "barrier_points_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_points" ADD CONSTRAINT "barrier_points_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "barrier_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_points" ADD CONSTRAINT "barrier_points_other_id_fkey" FOREIGN KEY ("other_id") REFERENCES "barrier_participants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_settings" ADD CONSTRAINT "barrier_settings_version_chk" CHECK ("version" >= 1);
ALTER TABLE "barrier_campaigns" ADD CONSTRAINT "barrier_campaigns_values_chk" CHECK ("seed" > 0 AND "version" >= 1 AND "day" >= 0 AND "starts_at" < "ends_at" AND char_length("name") BETWEEN 2 AND 80 AND ("code" IS NULL OR "code" ~ '^[A-Z2-9]{6}$') AND ("boss_life" IS NULL OR "boss_life" BETWEEN 0 AND "boss_max"));
ALTER TABLE "barrier_scopes" ADD CONSTRAINT "barrier_scopes_one_chk" CHECK (num_nonnulls("class_id", "academic_level_id", "school_id") = 1);
ALTER TABLE "barrier_colonies" ADD CONSTRAINT "barrier_colonies_values_chk" CHECK ("position" BETWEEN 0 AND 9 AND "difficulty" BETWEEN 1 AND 3 AND "threshold" >= 0);
ALTER TABLE "barrier_participants" ADD CONSTRAINT "barrier_participants_values_chk" CHECK ("points" >= 0 AND "spent" >= 0 AND "drive" >= 0 AND "fighter_seed" > 0 AND "skill" BETWEEN 0 AND 1 AND "state" IN ('ACTIF', 'PARTI', 'EXCLU') AND ("colony" IS NULL OR "colony" BETWEEN 0 AND 9));
ALTER TABLE "barrier_points" ADD CONSTRAINT "barrier_points_values_chk" CHECK ("balance" >= 0 AND "kind" IN ('GAIN', 'PERTE', 'DON', 'DEPENSE'));

-- Le journal ne se réécrit pas : une ligne corrigée serait une triche invisible. Il ne part qu'avec sa campagne ou son élève.
CREATE OR REPLACE FUNCTION app.barrier_points_append_only() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF pg_trigger_depth() < 2 THEN RAISE EXCEPTION 'le journal des points ne se modifie pas'; END IF;
    RETURN OLD;
  END IF;
  IF (NEW.id, NEW.campaign_id, NEW.participant_id, NEW.day, NEW.delta, NEW.kind, NEW.reason, NEW.balance, NEW.seq) IS DISTINCT FROM (OLD.id, OLD.campaign_id, OLD.participant_id, OLD.day, OLD.delta, OLD.kind, OLD.reason, OLD.balance, OLD.seq) THEN
    RAISE EXCEPTION 'le journal des points ne se modifie pas';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER barrier_points_append_only BEFORE UPDATE OR DELETE ON barrier_points FOR EACH ROW EXECUTE FUNCTION app.barrier_points_append_only();

-- ── Droits ──
CREATE OR REPLACE FUNCTION app.hosts_campaign(c uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM barrier_campaigns x WHERE x.id = c AND x.format IN ('CLASSE', 'INTERCLASSES') AND (x.host_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM barrier_scopes s JOIN classes k ON k.id = s.class_id WHERE s.campaign_id = c AND k.teacher_id = auth.uid())));
$$;
CREATE OR REPLACE FUNCTION app.plays_as(p uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM barrier_participants x WHERE x.id = p AND x.student_id = auth.uid());
$$;
CREATE OR REPLACE FUNCTION app.my_barrier_ids(c uuid) RETURNS uuid[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(array_agg(x.id), '{}') FROM barrier_participants x WHERE x.campaign_id = c AND x.student_id = auth.uid();
$$;
-- Une campagne se voit quand on y est inscrit, qu'on la mène, ou qu'elle est ouverte à sa classe.
CREATE OR REPLACE FUNCTION app.sees_campaign(c uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT app.hosts_campaign(c)
      OR EXISTS (SELECT 1 FROM barrier_participants p WHERE p.campaign_id = c AND p.student_id = auth.uid())
      OR EXISTS (SELECT 1 FROM barrier_scopes s JOIN class_memberships k ON k.class_id = s.class_id WHERE s.campaign_id = c AND k.student_id = auth.uid() AND k.status = 'ACTIVE');
$$;
REVOKE ALL ON FUNCTION app.hosts_campaign(uuid), app.plays_as(uuid), app.my_barrier_ids(uuid), app.sees_campaign(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.hosts_campaign(uuid), app.plays_as(uuid), app.my_barrier_ids(uuid), app.sees_campaign(uuid) TO authenticated;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['barrier_settings', 'barrier_campaigns', 'barrier_scopes', 'barrier_colonies', 'barrier_participants', 'barrier_points'] LOOP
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
CREATE POLICY barrier_settings_select ON barrier_settings FOR SELECT TO authenticated USING (app.is_admin());
CREATE POLICY barrier_campaigns_select ON barrier_campaigns FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_campaign(id));
CREATE POLICY barrier_scopes_select ON barrier_scopes FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_campaign(campaign_id));
CREATE POLICY barrier_colonies_select ON barrier_colonies FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_campaign(campaign_id));
-- Points, colonie et objectif des autres passent par le serveur, qui sait ce que chacun a le droit de voir.
CREATE POLICY barrier_participants_select ON barrier_participants FOR SELECT TO authenticated USING (student_id = auth.uid() OR app.is_admin());
CREATE POLICY barrier_points_select ON barrier_points FOR SELECT TO authenticated USING (app.is_admin() OR app.plays_as(participant_id));
