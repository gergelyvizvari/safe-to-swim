# Self-hosting on Hetzner (Coolify)

The API and the catalogue database run as one Docker Compose stack (`docker-compose.yml`):

| Service | What it is | Public |
| --- | --- | --- |
| `db` | PostgreSQL 16 + PostGIS, schema from `supabase/migrations` (built by `deploy/db/Dockerfile`) | no |
| `postgrest` | PostgREST, the same REST interface the code used on Supabase | no |
| `api` | `server/index.js`: the `api/` handlers, `/health`, gzip, and the source checks every 60 s (replaces pg_cron) | yes, port 8080 |

## Coolify setup

1. New resource → Docker Compose, from this repository, branch `main`, compose file `docker-compose.yml`.
2. Variables: `POSTGRES_PASSWORD`, `AUTHENTICATOR_PASSWORD`, `PGRST_JWT_SECRET` (32+ random characters), `CRON_SECRET`,
   and `DATABASE_SERVICE_TOKEN` = output of `PGRST_JWT_SECRET=... node scripts/make-service-token.mjs`.
   Optional: `RESEND_API_KEY`, `RESEND_FROM_EMAIL` for the contact form.
3. Domain on the `api` service only (port 8080), e.g. `safetoswim-api.gregsolutions.dev`; an A record in Vercel DNS points it at the server.

The init scripts run only when the `db` volume is empty. They create the Supabase-style roles
(`anon`, `authenticated`, `service_role`, `authenticator`) and put PostGIS/unaccent in the `extensions` schema.

## Copying the data from Supabase

Reads Supabase with the existing secret key and inserts into the new PostgREST (insert-or-ignore, safe to rerun),
then prints source and target row counts per table:

```bash
TARGET_REST_URL=<postgrest URL> TARGET_SERVICE_TOKEN=<service token> node --env-file=.env.supabase.local scripts/copy-database.mjs
```

PostgREST is not public, so run it from inside the stack (or through a temporary port/SSH tunnel). Run `analyze` in the database afterwards.

Tested locally on 2026-12-16 with OrbStack: all 8 tables copied with matching counts (21 113 locations, 57 996 location sources),
the catalogue, detail, search and observations endpoints answered, and the 60-second source checks wrote `source_state`.
