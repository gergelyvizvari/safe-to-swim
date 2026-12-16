# PostgreSQL + PostGIS with the catalogue schema. Init scripts run only on an empty data volume.
FROM postgis/postgis:16-3.4-alpine
COPY deploy/db/00-roles.sh /docker-entrypoint-initdb.d/00-roles.sh
COPY supabase/migrations/202609080001_catalog.sql /docker-entrypoint-initdb.d/05-catalog.sql
COPY supabase/migrations/202612160001_webcam_state.sql /docker-entrypoint-initdb.d/06-webcam-state.sql
