import { getLocales } from 'expo-localization';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { normalizeFavourites, favouriteRecord } from '../../../shared/favourites.js';
import { loadLanguage, localeFor, makeTranslator, resolveLanguage } from '../../../shared/i18n.js';
import { KEYS, storage } from './storage';
import type { Location } from './api';

type Favourite = { id: string; name: string; area?: string; nation?: string; waterType?: string };
type WindUnit = 'km/h' | 'mph' | null;

type AppStateValue = {
  ready: boolean;
  language: string;
  locale: string;
  t: (key: string, variables?: Record<string, string | number>) => string;
  setLanguage: (language: string) => void;
  locationId: string;
  setLocationId: (id: string) => void;
  favourites: Favourite[];
  isFavourite: (id: string) => boolean;
  toggleFavourite: (location: Location) => void;
  windUnit: WindUnit;
  setWindUnit: (unit: WindUnit) => void;
};

const AppState = createContext<AppStateValue | null>(null);

const DEFAULT_LOCATION = 'brighton';

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [language, setLanguageState] = useState(() => resolveLanguage(getLocales()[0]?.languageCode ?? 'en'));
  const [languageVersion, setLanguageVersion] = useState(0);
  const [locationId, setLocationIdState] = useState(DEFAULT_LOCATION);
  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [windUnit, setWindUnitState] = useState<WindUnit>(null);

  useEffect(() => {
    (async () => {
      const [savedLanguage, savedLocation, savedFavourites, savedWind] = await Promise.all(
        [KEYS.language, KEYS.location, KEYS.favourites, KEYS.windUnit].map(storage.get));
      if (savedLanguage) setLanguageState(resolveLanguage(savedLanguage));
      if (savedLocation) setLocationIdState(savedLocation);
      try { setFavourites(normalizeFavourites(JSON.parse(savedFavourites ?? '[]')) as Favourite[]); } catch { /* keep empty */ }
      if (savedWind === 'km/h' || savedWind === 'mph') setWindUnitState(savedWind);
      setReady(true);
    })();
  }, []);

  // Five language packs ship in the bundle; the other 39 load on demand.
  useEffect(() => {
    let cancelled = false;
    loadLanguage(language).then(() => { if (!cancelled) setLanguageVersion(v => v + 1); }).catch(() => {});
    return () => { cancelled = true; };
  }, [language]);

  const setLanguage = useCallback((value: string) => {
    const resolved = resolveLanguage(value);
    setLanguageState(resolved);
    storage.set(KEYS.language, resolved);
  }, []);

  const setLocationId = useCallback((id: string) => {
    setLocationIdState(id);
    storage.set(KEYS.location, id);
  }, []);

  const setWindUnit = useCallback((unit: WindUnit) => {
    setWindUnitState(unit);
    if (unit) storage.set(KEYS.windUnit, unit);
  }, []);

  const toggleFavourite = useCallback((location: Location) => {
    setFavourites(current => {
      const exists = current.some(item => item.id === location.id);
      const next = exists ? current.filter(item => item.id !== location.id) : [...current, favouriteRecord(location)].filter(Boolean);
      const normalized = normalizeFavourites(next) as Favourite[];
      storage.set(KEYS.favourites, JSON.stringify(normalized));
      return normalized;
    });
  }, []);

  const value = useMemo<AppStateValue>(() => ({
    ready,
    language,
    locale: localeFor(language),
    t: makeTranslator(language),
    setLanguage,
    locationId,
    setLocationId,
    favourites,
    isFavourite: (id: string) => favourites.some(item => item.id === id),
    toggleFavourite,
    windUnit,
    setWindUnit,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [ready, language, languageVersion, locationId, favourites, windUnit, setLanguage, setLocationId, toggleFavourite, setWindUnit]);

  return <AppState.Provider value={value}>{children}</AppState.Provider>;
}

export function useAppState() {
  const value = useContext(AppState);
  if (!value) throw new Error('useAppState must be used inside AppStateProvider');
  return value;
}
