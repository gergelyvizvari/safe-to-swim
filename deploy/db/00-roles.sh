#!/bin/sh
# Runs before 05-catalog.sql, which must create PostGIS in "extensions" before the image's own
# 10_postgis.sh would put it in "public".
# Roles the schema and PostgREST expect (the same names Supabase uses).
# service_role bypasses row-level security like Supabase's; anon gets nothing.
set -eu
psql -v ON_ERROR_STOP=1 -v auth_pw="$AUTHENTICATOR_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
create schema if not exists extensions;
-- As on Supabase: PostGIS and unaccent live in "extensions", which is on the search path.
alter database safetoswim set search_path = "$user", public, extensions;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create role authenticator login noinherit password :'auth_pw';
grant anon, authenticated, service_role to authenticator;
grant usage on schema public to anon, authenticated, service_role;
SQL
