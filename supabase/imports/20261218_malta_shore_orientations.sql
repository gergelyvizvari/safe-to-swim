begin;
-- Fill only missing orientations; preserve every unrelated metadata field.
-- A changed ID, coordinate or water type must be reviewed again.
with proposed as (select * from jsonb_to_recordset('[{"locationId":"eea-MT0260266600000D12","latitude":36.07266,"longitude":14.25798,"seaBearing":90,"shoreOrientation":{"seaBearing":90,"distanceMetres":4,"radiusMetres":60,"wayIds":[518601057],"nearestSegment":87,"nearestWayId":518601057,"shorePoint":{"latitude":36.072664855947224,"longitude":14.258021977443107},"method":"length-weighted-local-coastline-right-normal","precision":"estimated","reviewNote":"Automatic length-weighted local right normal (OSM: land left, water right); not reviewed on a map plot. Catalogue point may be landward of the mapped shore; no location coordinate changed.","wayVersions":[{"id":518601057,"version":18}],"source":"OpenStreetMap contributors","sourceUrl":"https://www.openstreetmap.org/copyright","license":"ODbL-1.0","estimated":true,"reviewed":false,"checkedAt":"2026-12-18","sourceTimestamp":"2026-12-18","snapshotFile":"2026-12-18-malta-osm.json"}}]'::jsonb)
  as p("locationId" text, latitude double precision, longitude double precision, "seaBearing" double precision, "shoreOrientation" jsonb))
update public.locations l set metadata=l.metadata || jsonb_build_object('seaBearing',p."seaBearing",'shoreOrientation',p."shoreOrientation"),updated_at=now()
from proposed p where l.id=p."locationId" and l.active and l.water_type='coastal'
  and abs(l.latitude-p.latitude)<=0.00001 and abs(l.longitude-p.longitude)<=0.00001
  and (l.metadata->'seaBearing' is null or l.metadata->'seaBearing'='null'::jsonb);
commit;
