begin;
-- The municipality moved the bathing zone from Coupure to Langerei/Sasplein.
-- Primary evidence: https://www.brugge.be/nieuws/nieuwe-locatie-voor-zomerzwemmen-de-brugse-binnenstad
-- Published2025-09-17; current2026 municipal swimming page confirms Sasplein.
-- Keep the stable ID, coordinates, source bindings and annual history. Never relabel
-- the old sample point as Langerei. Catalogue reimports do not update active.
update public.locations set active=false, updated_at=now()
where id='eea-BEVL_BW_BRU01' and nation='Belgium' and name='BRUGGE COUPURE'
 and water_type='lake' and abs(latitude-51.20827)<0.00001
 and abs(longitude-3.234)<0.00001 and active=true;
commit;
