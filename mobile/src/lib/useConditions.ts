import { useCallback, useEffect, useState } from 'react';

import { buildMarineUrl, buildWeatherUrl, fetchJson, isDataStale, normalize, retainAfterFailure, fallbackFor } from '../../../shared/coastalData.js';
import type { Location } from './api';

const REFRESH_MS = 5 * 60 * 1000;

// Mirrors the website's useCoastalConditions: weather + marine from Open-Meteo, normalised by shared code.
export function useConditions(location: Location | null) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  useEffect(() => {
    if (!location) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    setLoading(true);
    const weatherTarget = location.sources?.find(s => s.type === 'weather' && s.adapter === 'open_meteo_weather');
    const marineTarget = location.sources?.find(s => s.type === 'marine' && s.adapter === 'open_meteo_marine');
    const point = (target?: { latitude?: number; longitude?: number }) =>
      Number.isFinite(target?.latitude) && Number.isFinite(target?.longitude) ? target : location;
    Promise.allSettled([
      location.sources && !weatherTarget ? Promise.resolve(null) : fetchJson(buildWeatherUrl(point(weatherTarget)), controller.signal),
      location.marineModelSupported === false || (location.sources && !marineTarget) ? Promise.resolve(null) : fetchJson(buildMarineUrl(point(marineTarget)), controller.signal),
    ]).then(([weather, marine]) => {
      const w = weather.status === 'fulfilled' ? weather.value : null;
      const m = marine.status === 'fulfilled' ? marine.value : null;
      setData((previous: any) => (!w && !m ? retainAfterFailure(previous ?? fallbackFor(location), location) : normalize(w, m, location)));
    }).finally(() => { clearTimeout(timeout); setLoading(false); });
    return () => { clearTimeout(timeout); controller.abort(); };
  }, [location, refreshKey]);

  useEffect(() => {
    const interval = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(interval);
  }, [refresh]);

  const current = data && location && data.locationId === location.id ? data : null;
  return { data: current && isDataStale(current, Date.now()) ? { ...current, source: 'stale' } : current, loading: loading || !current, refresh };
}
