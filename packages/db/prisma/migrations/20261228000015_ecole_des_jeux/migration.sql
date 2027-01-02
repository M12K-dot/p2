-- Le Lycée Sang-Froid (univers 15), et ce que tout univers peut reprendre : saisons classées par
-- niveau, bourse de points virtuels avec son registre, réglages d'univers, spectateurs d'une partie.
-- Aucun montant réel ici : ni prix, ni dépôt, ni retrait. Seul le serveur écrit.

CREATE TABLE "universe_settings" (
    "universe_id" UUID NOT NULL,
    "config" JSONB NOT NULL DEFAULT '{}',
    "updated_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_settings_pkey" PRIMARY KEY ("universe_id")
);

CREATE TABLE "universe_seasons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "universe_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "name_en" TEXT,
    "starts_at" TIMESTAMPTZ(6) NOT NULL,
    "ends_at" TIMESTAMPTZ(6) NOT NULL,
    "closed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_seasons_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "universe_standings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "season_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "academic_level_id" UUID NOT NULL,
    "points" INTEGER NOT NULL DEFAULT 0,
    "played" INTEGER NOT NULL DEFAULT 0,
    "won" INTEGER NOT NULL DEFAULT 0,
    "rank" INTEGER,
    "title" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_standings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "universe_wallets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "worn" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_wallets_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "universe_ledger" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "student_id" UUID NOT NULL,
    "universe_id" UUID NOT NULL,
    "match_id" UUID,
    "kind" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "balance_after" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "universe_ledger_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "match_watchers" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "match_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_watchers_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "universe_settings_updated_by_user_id_idx" ON "universe_settings"("updated_by_user_id");

CREATE UNIQUE INDEX "universe_seasons_universe_id_number_key" ON "universe_seasons"("universe_id", "number");

CREATE INDEX "universe_seasons_universe_id_ends_at_idx" ON "universe_seasons"("universe_id", "ends_at");

CREATE UNIQUE INDEX "universe_standings_season_id_student_id_key" ON "universe_standings"("season_id", "student_id");

CREATE INDEX "universe_standings_season_id_academic_level_id_points_idx" ON "universe_standings"("season_id", "academic_level_id", "points");

CREATE INDEX "universe_standings_academic_level_id_idx" ON "universe_standings"("academic_level_id");

CREATE INDEX "universe_standings_student_id_idx" ON "universe_standings"("student_id");

CREATE UNIQUE INDEX "universe_wallets_student_id_universe_id_key" ON "universe_wallets"("student_id", "universe_id");

CREATE INDEX "universe_wallets_universe_id_idx" ON "universe_wallets"("universe_id");

CREATE UNIQUE INDEX "universe_ledger_student_id_universe_id_kind_ref_key" ON "universe_ledger"("student_id", "universe_id", "kind", "ref");

CREATE INDEX "universe_ledger_student_id_universe_id_created_at_idx" ON "universe_ledger"("student_id", "universe_id", "created_at");

CREATE INDEX "universe_ledger_universe_id_idx" ON "universe_ledger"("universe_id");

CREATE INDEX "universe_ledger_match_id_idx" ON "universe_ledger"("match_id");

CREATE UNIQUE INDEX "match_watchers_match_id_student_id_key" ON "match_watchers"("match_id", "student_id");

CREATE INDEX "match_watchers_student_id_created_at_idx" ON "match_watchers"("student_id", "created_at");

ALTER TABLE "universe_settings" ADD CONSTRAINT "universe_settings_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_settings" ADD CONSTRAINT "universe_settings_updated_by_user_id_fkey" FOREIGN KEY ("updated_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "universe_seasons" ADD CONSTRAINT "universe_seasons_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_standings" ADD CONSTRAINT "universe_standings_season_id_fkey" FOREIGN KEY ("season_id") REFERENCES "universe_seasons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_standings" ADD CONSTRAINT "universe_standings_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_standings" ADD CONSTRAINT "universe_standings_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_wallets" ADD CONSTRAINT "universe_wallets_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_wallets" ADD CONSTRAINT "universe_wallets_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_ledger" ADD CONSTRAINT "universe_ledger_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_ledger" ADD CONSTRAINT "universe_ledger_universe_id_fkey" FOREIGN KEY ("universe_id") REFERENCES "universes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_ledger" ADD CONSTRAINT "universe_ledger_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "match_watchers" ADD CONSTRAINT "match_watchers_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "match_watchers" ADD CONSTRAINT "match_watchers_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "universe_seasons" ADD CONSTRAINT "universe_seasons_values_chk" CHECK ("number" >= 1 AND "ends_at" > "starts_at");
ALTER TABLE "universe_standings" ADD CONSTRAINT "universe_standings_values_chk" CHECK ("points" >= 0 AND "played" >= 0 AND "won" BETWEEN 0 AND "played" AND ("rank" IS NULL OR "rank" >= 1));
ALTER TABLE "universe_wallets" ADD CONSTRAINT "universe_wallets_balance_chk" CHECK ("balance" >= 0);
ALTER TABLE "universe_ledger" ADD CONSTRAINT "universe_ledger_values_chk" CHECK ("amount" <> 0 AND "balance_after" >= 0);

-- Le registre ne se réécrit pas : une ligne posée reste comme elle est. Seul le lien vers une partie
-- supprimée peut se vider.
CREATE OR REPLACE FUNCTION app.ledger_is_append_only() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.match_id IS NULL AND (NEW.student_id, NEW.universe_id, NEW.kind, NEW.ref, NEW.amount, NEW.balance_after, NEW.created_at) IS NOT DISTINCT FROM (OLD.student_id, OLD.universe_id, OLD.kind, OLD.ref, OLD.amount, OLD.balance_after, OLD.created_at) THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'le registre des points ne se modifie pas';
END $$;
CREATE TRIGGER universe_ledger_append_only BEFORE UPDATE ON "universe_ledger" FOR EACH ROW EXECUTE FUNCTION app.ledger_is_append_only();

-- ── Droits ──
-- Un spectateur admis voit la partie ; ses secrets, eux, ne quittent jamais le serveur.
CREATE OR REPLACE FUNCTION app.sees_match(m uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT app.hosts_match(m)
      OR EXISTS (SELECT 1 FROM match_seats s WHERE s.match_id = m AND s.student_id = auth.uid())
      OR EXISTS (SELECT 1 FROM match_watchers w WHERE w.match_id = m AND w.student_id = auth.uid())
      OR EXISTS (SELECT 1 FROM matches x JOIN class_memberships k ON k.class_id IN (x.class_id, x.rival_class_id) WHERE x.id = m AND x.access = 'CLASS' AND k.student_id = auth.uid() AND k.status = 'ACTIVE')
      OR EXISTS (SELECT 1 FROM matches x JOIN students s ON s.academic_level_id = x.academic_level_id WHERE x.id = m AND x.access = 'LEVEL' AND x.status = 'LOBBY' AND s.user_id = auth.uid());
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['universe_settings', 'universe_seasons', 'universe_standings', 'universe_wallets', 'universe_ledger', 'match_watchers'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at()', t || '_touch_updated_at', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO authenticated WITH CHECK (app.is_admin())', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin())', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO authenticated USING (app.is_admin())', t || '_delete', t);
  END LOOP;
END $$;
CREATE POLICY universe_settings_select ON universe_settings FOR SELECT TO authenticated USING (app.is_admin());
CREATE POLICY universe_seasons_select ON universe_seasons FOR SELECT TO authenticated USING (app.is_admin() OR EXISTS (SELECT 1 FROM universes u WHERE u.id = universe_id AND u.status = 'PUBLISHED'));
-- Chacun lit sa ligne ; le tableau du niveau est servi par le serveur, sous les noms d'arène seulement.
CREATE POLICY universe_standings_select ON universe_standings FOR SELECT TO authenticated USING (app.can_view_student(student_id));
CREATE POLICY universe_wallets_select ON universe_wallets FOR SELECT TO authenticated USING (app.can_view_student(student_id));
CREATE POLICY universe_ledger_select ON universe_ledger FOR SELECT TO authenticated USING (app.can_view_student(student_id));
CREATE POLICY match_watchers_select ON match_watchers FOR SELECT TO authenticated USING (student_id = auth.uid() OR app.is_admin() OR app.hosts_match(match_id));
