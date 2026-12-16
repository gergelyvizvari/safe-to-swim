# Self-hosting on Hetzner (Coolify)

The API and the catalogue database run as one Docker Compose stack (`docker-compose.yml`):

| Service | What it is | Public |
| --- | --- | --- |
| `db` | PostgreSQL 16 + PostGIS, schema from `supabase/migrations` (built by `deploy/db/Dockerfile`) | no |
| `postgrest` | PostgREST, the same REST interface the code used on Supabase | no |
| `api` | `server/index.js`: the `api/` handlers, `/health`, gzip, the source checks every 60 s (replaces pg_cron) and the webcam page checks every 10 min | yes, port 8080 |

## Coolify setup

1. New resource → Docker Compose, from this repository, branch `main`, compose file `docker-compose.yml`.
2. Secrets: none to type. Coolify generates `SERVICE_PASSWORD_POSTGRES`, `SERVICE_PASSWORD_AUTHENTICATOR`,
   `SERVICE_PASSWORD_64_JWT` and `SERVICE_PASSWORD_CRON` from the compose file; the API signs its PostgREST token from the JWT secret.
   Optional, entered by the owner: `RESEND_API_KEY`, `RESEND_FROM_EMAIL` for the contact form.
3. Domain on the `api` service only (port 8080), e.g. `safetoswim-api.gregsolutions.dev`; an A record in Vercel DNS points it at the server.

The init scripts run only when the `db` volume is empty. They create the Supabase-style roles
(`anon`, `authenticated`, `service_role`, `authenticator`) and put PostGIS/unaccent in the `extensions` schema.

## Applying a new migration to the running database

Init scripts only run on an empty volume, so a migration added later is applied once by hand.
Every migration in `supabase/migrations/` is written to be safe to rerun. In Coolify, open a terminal
on the `db` container and run, for example:

```bash
psql -U postgres -d safetoswim -f - < supabase/migrations/202612160001_webcam_state.sql
```

(or paste the file's contents into `psql -U postgres -d safetoswim`). The same goes for data imports in
`supabase/imports/` that the daily research PRs prepare.

## Webcam checks

`WEBCAM_CHECK_INTERVAL_SECONDS` (600 in the compose file) runs `/api/webcam-checks`: each tick fetches the
source page and any embed players of at most 10 cameras from `shared/webcamSources.js` that were not checked
for 20 hours, and stores the result in `webcam_state`. `GET /api/webcams` returns it; a camera is `flagged`
after 3 failed days in a row or a 404/410. A reachable page does not prove a live picture.

## Copying the data from Supabase

Reads Supabase with the existing secret key and inserts into the new PostgREST (insert-or-ignore, safe to rerun),
then prints source and target row counts per table:

```bash
TARGET_REST_URL=<postgrest URL> TARGET_JWT_SECRET=<SERVICE_PASSWORD_64_JWT> node --env-file=.env.supabase.local scripts/copy-database.mjs
```

PostgREST is not public, so run it inside the stack: temporarily add `SUPABASE_URL: ${SUPABASE_URL:-}` and
`SUPABASE_SECRET_KEY: ${SUPABASE_SECRET_KEY:-}` to the api service in `docker-compose.yml`, set both in the Coolify variables, redeploy, open the Terminal of the `api` container and run `node scripts/copy-database.mjs`. Inside the container the target
defaults to the stack's own PostgREST and JWT secret. Afterwards remove them from the compose file first (Coolify refuses to delete variables the compose file uses), then in Coolify.
Done on 2026-12-16: all 8 tables copied to the Hetzner stack with matching counts.

Tested locally on 2026-12-16 with OrbStack: all 8 tables copied with matching counts (21 113 locations, 57 996 location sources),
the catalogue, detail, search and observations endpoints answered, and the 60-second source checks wrote `source_state`.

## Web on Vercel

The web build stays on Vercel. `vercel.json` rewrites `/api/*` to `https://safetoswim-api.gregsolutions.dev/api/*`,
and `.vercelignore` leaves `api/` out so Vercel deploys no functions (functions would take precedence over the rewrite).
Vercel's git auto-deploys are off; deploy with `vercel deploy --prod` from a clean checkout of `main`.
