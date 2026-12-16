import { useCallback, useEffect, useState } from 'react';

import { API_BASE } from './config';
import type { Location } from './api';

const TYPES = ['temperature', 'wind', 'storm', 'quality', 'windForecast', 'waveForecast'];

// Official observations (HungaroMet, NNGYK, …) for locations bound to such sources; mirrors the web hook.
export function useObservations(location: Location | null) {
  const enabled = location?.sources?.some(s => TYPES.includes(s.type)) ?? false;
  const [state, setState] = useState<{ locationId: string | null; items: any[]; loading: boolean; error: boolean }>({ locationId: null, items: [], loading: false, error: false });
  const [refreshKey, setRefreshKey] = useState(0);
  const [now, setNow] = useState(Date.now);
  const refresh = useCallback(() => { setNow(Date.now()); setRefreshKey(k => k + 1); }, []);

  useEffect(() => {
    if (!enabled || !location) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    setState(previous => ({ ...previous, loading: true }));
    fetch(`${API_BASE}/api/observations?location=${encodeURIComponent(location.id)}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error('Unavailable'); return r.json(); })
      .then(data => {
        if (data.locationId !== location.id || !Array.isArray(data.items)) throw new Error('Invalid observations');
        setState({ locationId: location.id, items: data.items, loading: false, error: false });
      })
      .catch(() => { if (!controller.signal.aborted) setState(p => ({ locationId: location.id, items: p.locationId === location.id ? p.items : [], loading: false, error: true })); })
      .finally(() => clearTimeout(timeout));
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [location, enabled, refreshKey]);

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(refresh, 60000);
    return () => clearInterval(interval);
  }, [enabled, refresh]);

  const current = enabled && location && state.locationId === location.id ? state : { locationId: location?.id ?? null, items: [], loading: enabled, error: false };
  return { ...current, now, refresh, enabled };
}
