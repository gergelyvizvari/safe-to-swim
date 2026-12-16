-- River bathing sites from the EEA list (for example the Tisza beaches in Szeged).
-- They use the inland weather-evidence assessment, like lakes, never the marine model.
-- Safe to run more than once on an existing database.
begin;
insert into public.water_types values ('river', 'River') on conflict do nothing;
commit;
