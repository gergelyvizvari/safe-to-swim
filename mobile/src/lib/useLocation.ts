import { useEffect, useState } from 'react';

import { fetchLocation, Location } from './api';

export function useLocationRecord(id: string) {
  const [location, setLocation] = useState<Location | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    fetchLocation(id, controller.signal).then(setLocation).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [id]);
  return { location: location?.id === id ? location : null, error };
}
