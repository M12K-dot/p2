-- Un monde que bâtissent ensemble toutes les parties d'un mode, pour un niveau et une saison (La Civilisation ultime).
CREATE TABLE "shared_worlds" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "mode_id" UUID NOT NULL,
    "academic_level_id" UUID NOT NULL,
    "season" INTEGER NOT NULL,
    "state" JSONB NOT NULL,
    "matches" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shared_worlds_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "shared_worlds_mode_id_academic_level_id_season_key" ON "shared_worlds"("mode_id", "academic_level_id", "season");

CREATE INDEX "shared_worlds_academic_level_id_idx" ON "shared_worlds"("academic_level_id");

ALTER TABLE "shared_worlds" ADD CONSTRAINT "shared_worlds_mode_id_fkey" FOREIGN KEY ("mode_id") REFERENCES "play_modes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shared_worlds" ADD CONSTRAINT "shared_worlds_academic_level_id_fkey" FOREIGN KEY ("academic_level_id") REFERENCES "academic_levels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "shared_worlds" ADD CONSTRAINT "shared_worlds_values_chk" CHECK ("season" >= 0 AND "matches" >= 0);

-- ── Droits : un élève voit le monde de son niveau ; seul le serveur y ajoute, à la fin d'une partie arbitrée ──
CREATE TRIGGER shared_worlds_touch_updated_at BEFORE UPDATE ON shared_worlds FOR EACH ROW EXECUTE FUNCTION app.touch_updated_at();
ALTER TABLE shared_worlds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE shared_worlds FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON shared_worlds TO authenticated;
CREATE POLICY shared_worlds_select ON shared_worlds FOR SELECT TO authenticated USING (app.is_admin() OR EXISTS (SELECT 1 FROM students s WHERE s.user_id = auth.uid() AND s.academic_level_id = shared_worlds.academic_level_id));
CREATE POLICY shared_worlds_insert ON shared_worlds FOR INSERT TO authenticated WITH CHECK (app.is_admin());
CREATE POLICY shared_worlds_update ON shared_worlds FOR UPDATE TO authenticated USING (app.is_admin()) WITH CHECK (app.is_admin());
CREATE POLICY shared_worlds_delete ON shared_worlds FOR DELETE TO authenticated USING (app.is_admin());
