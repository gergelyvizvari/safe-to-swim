import { API_BASE } from './config';

export type Location = {
  id: string;
  name: string;
  area?: string;
  nation: string;
  latitude: number;
  longitude: number;
  waterType?: 'coastal' | 'lake' | 'river';
  marineModelSupported?: boolean;
  seaBearing?: number | null;
  sources?: { type: string; adapter: string; latitude?: number; longitude?: number }[];
  [key: string]: unknown;
};

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { signal });
  if (!response.ok) throw new Error(`API ${response.status}`);
  return response.json() as Promise<T>;
}

export const fetchLocation = (id: string, signal?: AbortSignal) =>
  getJson<Location>(`/api/catalogue?id=${encodeURIComponent(id)}`, signal);

export const searchLocations = (params: Record<string, string | number>, signal?: AbortSignal) =>
  getJson<{ total: number; items: Location[] }>(`/api/catalogue?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`, signal);

export const fetchWeatherAlerts = (id: string, language: string, signal?: AbortSignal) =>
  getJson<unknown>(`/api/weather-alerts?${new URLSearchParams({ location: id, language })}`, signal);
