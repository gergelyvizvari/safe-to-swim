-- Merge the twelve hand-written UK beaches into their official records (see shared/locationAliases.js).
-- The official row becomes featured, gets the curated extras and keeps the old name as a search alias.
-- The hand-written row is deactivated, never deleted; metadata.mergedInto records where it went.
-- Idempotent: re-running changes nothing. A legacy row is only retired when its official row is active.
begin;

create temporary table legacy_merge (legacy_id text primary key, official_id text not null, alias text, extras jsonb not null) on commit drop;
insert into legacy_merge values
  ('brighton', 'ea-ukj2100-14950', 'Brighton Beach', '{"hasDetailedMap":true,"rnliUrl":"https://rnli.org/find-my-nearest/lifeguarded-beaches/brighton-beach"}'::jsonb),
  ('bournemouth', 'ea-ukk2101-19100', 'Bournemouth Beach', '{}'::jsonb),
  ('fistral', 'ea-ukk3106-32200', 'Fistral Beach', '{}'::jsonb),
  ('blackpool', 'ea-ukd4200-42300', 'Blackpool Beach', '{}'::jsonb),
  ('scarborough-south', 'ea-uke2206-07400', null, '{}'::jsonb),
  ('whitley-bay', 'ea-ukc2203-04800', null, '{}'::jsonb),
  ('llandudno-north', 'nrw-ukl1301-40300', null, '{}'::jsonb),
  ('tenby-north', 'nrw-ukl1403-38100', 'Tenby North Beach', '{}'::jsonb),
  ('st-andrews-west', 'sepa-9316', 'St Andrews West Sands', '{}'::jsonb),
  ('portobello', 'sepa-4593', 'Portobello Beach', '{}'::jsonb),
  ('aberdeen', 'sepa-233616', 'Aberdeen Beach', '{}'::jsonb),
  ('portrush-east', 'daera-30047', 'Portrush East Strand', '{}'::jsonb);

update public.locations o set
  featured = true,
  metadata = o.metadata || m.extras || jsonb_build_object('nameRecord', (
    with record as (select coalesce(nullif(o.metadata->'nameRecord', 'null'::jsonb), '{"nativeLanguage":"en","names":{}}'::jsonb) as value)
    select case when m.alias is null or coalesce(value->'aliases', '[]'::jsonb) ? m.alias then value
      else jsonb_set(value, '{aliases}', coalesce(value->'aliases', '[]'::jsonb) || to_jsonb(m.alias)) end
    from record)),
  updated_at = now()
from legacy_merge m
where o.id = m.official_id and o.active;

update public.locations l set
  active = false,
  featured = false,
  metadata = l.metadata || jsonb_build_object('mergedInto', m.official_id),
  updated_at = now()
from legacy_merge m
where l.id = m.legacy_id
  and (l.active or l.featured or l.metadata->>'mergedInto' is distinct from m.official_id)
  and exists (select 1 from public.locations o where o.id = m.official_id and o.active);

commit;
