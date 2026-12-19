-- L'application exécute les requêtes élève/parent/enseignant avec SET LOCAL ROLE authenticated.
-- Le compte de connexion doit donc pouvoir prendre ce rôle. Inutile pour un superutilisateur
-- (PostgreSQL local) ni sur Supabase (postgres en est déjà membre), mais indispensable chez Neon
-- (neondb_owner a CREATEROLE sans être superutilisateur) : sans cela,
-- « permission denied to set role "authenticated" » sur toute page connectée.
-- INHERIT FALSE : le compte applicatif ne cumule pas les droits de ces rôles, il ne fait que les prendre.
DO $$
BEGIN
  IF (SELECT rolsuper FROM pg_roles WHERE rolname = current_user) THEN
    RETURN;
  END IF;
  IF current_setting('server_version_num')::int >= 160000 THEN
    EXECUTE format('GRANT anon, authenticated TO %I WITH INHERIT FALSE, SET TRUE', current_user);
  ELSE
    EXECUTE format('GRANT anon, authenticated TO %I', current_user);
  END IF;
END $$;
