import { useEffect, useState } from 'react';

import { API_BASE } from './config';
import type { Location } from './api';

// HungaroMet weather warnings for Hungarian sites; shared/safety.js folds them into the status.
export function useWeatherAlerts(location: Location | null, language: string) {
  const enabled = !!location && (location.nation === 'Hungary' || location.countryCode === 'HU');
  const key = `${location?.id}:${language}`;
  const [state, setState] = useState<any>({ key: '', items: [], status: 'unavailable' });

  useEffect(() => {
    if (!enabled || !location) return;
    let alive = true;
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const timer = setTimeout(() => controller?.abort(), 30000);
      fetch(`${API_BASE}/api/weather-alerts?${new URLSearchParams({ location: location.id, language })}`, { signal: controller.signal })
        .then(r => { if (!r.ok) throw new Error('Unavailable'); return r.json(); })
        .then(data => { if (alive && data.locationId === location.id) setState({ ...data, key }); })
        .catch(() => { if (alive) setState({ key, items: [], status: 'unavailable' }); })
        .finally(() => clearTimeout(timer));
    };
    load();
    const interval = setInterval(load, 5 * 60000);
    return () => { alive = false; controller?.abort(); clearInterval(interval); };
  }, [enabled, location, language, key]);

  return !enabled ? { supported: false, items: [], status: 'unsupported' } : state.key === key ? { ...state, loading: false } : { supported: true, items: [], loading: true };
}
