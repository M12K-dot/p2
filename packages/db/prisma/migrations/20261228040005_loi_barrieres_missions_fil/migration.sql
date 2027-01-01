-- La Loi des Barrières : missions limitées dans le temps, événements, fil de la campagne.
CREATE TABLE "barrier_missions" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "colony" INTEGER NOT NULL,
    "end_day" INTEGER NOT NULL,
    "need" INTEGER NOT NULL,
    "done_by" UUID[] DEFAULT ARRAY[]::UUID[],
    "state" TEXT NOT NULL DEFAULT 'OUVERTE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_missions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_events" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "colony" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'ANNONCE',
    "taken" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "barrier_feed" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "seq" SERIAL NOT NULL,
    "day" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "actor_id" UUID,
    "target_id" UUID,
    "colony" INTEGER,
    "amount" INTEGER,
    "detail" TEXT,
    "audience" UUID[] DEFAULT ARRAY[]::UUID[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "barrier_feed_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "barrier_missions_campaign_id_state_idx" ON "barrier_missions"("campaign_id", "state");

CREATE INDEX "barrier_events_campaign_id_day_idx" ON "barrier_events"("campaign_id", "day");

CREATE INDEX "barrier_feed_campaign_id_seq_idx" ON "barrier_feed"("campaign_id", "seq");

ALTER TABLE "barrier_missions" ADD CONSTRAINT "barrier_missions_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_events" ADD CONSTRAINT "barrier_events_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_feed" ADD CONSTRAINT "barrier_feed_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "barrier_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "barrier_missions" ADD CONSTRAINT "barrier_missions_values_chk" CHECK ("kind" IN ('chantier', 'enquete', 'sauvetage') AND "state" IN ('OUVERTE', 'REUSSIE', 'FINIE') AND "need" >= 1 AND "colony" BETWEEN 0 AND 9);
ALTER TABLE "barrier_events" ADD CONSTRAINT "barrier_events_values_chk" CHECK ("state" IN ('ANNONCE', 'ENCOURS', 'FINI') AND "colony" BETWEEN 0 AND 9);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['barrier_missions', 'barrier_events', 'barrier_feed'] LOOP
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
CREATE POLICY barrier_missions_select ON barrier_missions FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_campaign(campaign_id));
CREATE POLICY barrier_events_select ON barrier_events FOR SELECT TO authenticated USING (app.is_admin() OR app.sees_campaign(campaign_id));
CREATE POLICY barrier_feed_select ON barrier_feed FOR SELECT TO authenticated USING (app.is_admin() OR (cardinality(audience) = 0 AND app.sees_campaign(campaign_id)) OR audience && app.my_barrier_ids(campaign_id));
