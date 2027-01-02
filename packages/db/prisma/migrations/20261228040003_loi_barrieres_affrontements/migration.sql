-- La Loi des Barrières : affrontements en attente et épreuves. Les énoncés gardent leur graine : aucun élève ne lit ces lignes.
CREATE TABLE "barrier_clashes" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "colony" INTEGER NOT NULL,
    "author_id" UUID NOT NULL,
    "target_id" UUID,
    "state" TEXT NOT NULL DEFAULT 'OUVERT',
    "attackers" UUID[] DEFAULT ARRAY[]::UUID[],
    "defenders" UUID[] DEFAULT ARRAY[]::UUID[],
    "outcome" JSONB,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_clashes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_trials" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "participant_id" UUID NOT NULL,
    "clash_id" UUID,
    "side" INTEGER NOT NULL DEFAULT 0,
    "kind" TEXT NOT NULL,
    "colony" INTEGER NOT NULL,
    "config" JSONB NOT NULL DEFAULT '{}',
    "plan" JSONB NOT NULL,
    "questions" JSONB NOT NULL DEFAULT '[]',
    "answers" JSONB NOT NULL DEFAULT '[]',
    "state" TEXT NOT NULL DEFAULT 'ENCOURS',
    "asked_at" TIMESTAMPTZ(6) NOT NULL,
    "ended_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_trials_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "barrier_clashes_campaign_id_state_idx" ON "barrier_clashes"("campaign_id", "state");

CREATE INDEX "barrier_clashes_target_id_state_idx" ON "barrier_clashes"("target_id", "state");

CREATE INDEX "barrier_clashes_author_id_idx" ON "barrier_clashes"("author_id");

CREATE INDEX "barrier_trials_participant_id_state_idx" ON "barrier_trials"("participant_id", "state");

CREATE INDEX "barrier_trials_clash_id_idx" ON "barrier_trials"("clash_id");

CREATE INDEX "barrier_trials_campaign_id_idx" ON "barrier_trials"("campaign_id");

ALTER TABLE "barrier_clashes" ADD CONSTRAINT "barrier_clashes_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_trials" ADD CONSTRAINT "barrier_trials_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_trials" ADD CONSTRAINT "barrier_trials_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "barrier_participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_trials" ADD CONSTRAINT "barrier_trials_clash_id_fkey" FOREIGN KEY ("clash_id") REFERENCES "barrier_clashes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "barrier_clashes" ADD CONSTRAINT "barrier_clashes_values_chk" CHECK ("kind" IN ('duel', 'equipe', 'embuscade') AND "state" IN ('OUVERT', 'RESOLU', 'EXPIRE') AND "colony" BETWEEN 0 AND 9);
ALTER TABLE "barrier_trials" ADD CONSTRAINT "barrier_trials_values_chk" CHECK ("side" IN (0, 1) AND "state" IN ('ENCOURS', 'FINI', 'ABANDON') AND "colony" BETWEEN 0 AND 9);
-- Une seule épreuve à la fois : deux onglets ne donnent pas deux chances.
CREATE UNIQUE INDEX "barrier_trials_one_open_key" ON "barrier_trials"("participant_id") WHERE "state" = 'ENCOURS';

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['barrier_clashes', 'barrier_trials'] LOOP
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
-- Un piège posé ne se voit pas : chacun ne lit que les affrontements où il est nommé.
CREATE POLICY barrier_clashes_select ON barrier_clashes FOR SELECT TO authenticated USING (app.is_admin() OR app.plays_as(author_id) OR (kind <> 'embuscade' AND app.plays_as(target_id)));
CREATE POLICY barrier_trials_select ON barrier_trials FOR SELECT TO authenticated USING (app.is_admin());
