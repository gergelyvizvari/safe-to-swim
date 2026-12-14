begin;
-- Exact HaV testlocation NUTSKOD; correct EEA source coordinates, retain ID/history.
do $$ begin
 if not exists(select 1 from public.locations where id='eea-SE0110180000001864' and water_type='lake' and nation='Sweden' and ((latitude=59.3147 and longitude=17.9669) or (latitude=59.3618 and longitude=18.0485))) then raise exception 'Location identity/coordinate guard failed'; end if;
end $$;
update public.locations set latitude=59.3618,longitude=18.0485,
metadata=metadata || jsonb_build_object('latitude',59.3618,'longitude',18.0485,'coordinateCorrection',jsonb_build_object('reviewed',true,'checkedAt','2026-12-14','method','Official HaV testlocation point, exact NUTSKOD SE0110180000001864; municipality Frescati Hagväg18 cross-check','sourceUrl','https://www.havochvatten.se/badplatser-och-badvatten/kommuner/badplatser-i-stockholms-kommun/brunnsvikens-strandbad.html')),updated_at=now()
where id='eea-SE0110180000001864' and (latitude<>59.3618 or longitude<>18.0485);
update public.source_targets set config=config || jsonb_build_object('latitude',59.3618,'longitude',18.0485)
where id='open-meteo-weather:eea-SE0110180000001864' and source_id='open-meteo-weather'
 and (config->>'latitude')::numeric in (59.3147,59.3618) and (config->>'longitude')::numeric in (17.9669,18.0485);
commit;
