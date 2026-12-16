-- Daily reachability of the camera source pages listed in shared/webcamSources.js.
-- The camera list itself stays in code (reviewed through pull requests); this table only
-- records what the server saw. A reachable page never proves a live or current picture.
-- Safe to run more than once on an existing database.
create table if not exists public.webcam_state (
  webcam_id text primary key,
  status text not null check (status in ('reachable', 'unreachable', 'gone')),
  http_status integer,
  error_code text,
  checked_at timestamptz not null,
  succeeded_at timestamptz,
  consecutive_failures integer not null default 0
);

alter table public.webcam_state enable row level security;
revoke all on public.webcam_state from anon, authenticated;
grant all on public.webcam_state to service_role;
