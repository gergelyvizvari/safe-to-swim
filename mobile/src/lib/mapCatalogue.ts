import Supercluster from 'supercluster';

import { API_BASE } from './config';

export type MapItem = { id: string; name: string; area?: string; nation: string; latitude: number; longitude: number; waterType?: string };

export type Kind = 'all' | 'coastal' | 'lake' | 'river';

let catalogue: Promise<MapItem[]> | null = null;
const indexes = new Map<Kind, Supercluster<MapItem>>();

// The whole catalogue (~21 000 sites, ~0.6 MB gzipped) is loaded once and clustered on the device,
// with one cluster index per water-type filter so cluster counts match the filter.
export async function loadMapIndex(kind: Kind = 'all') {
  if (!catalogue) {
    catalogue = fetch(`${API_BASE}/api/catalogue?map=true`)
      .then(r => { if (!r.ok) throw new Error(`API ${r.status}`); return r.json() as Promise<MapItem[]>; })
      .then(items => items.filter(i => Number.isFinite(i.latitude) && Number.isFinite(i.longitude)))
      .catch(error => { catalogue = null; throw error; });
  }
  const items = await catalogue;
  if (!indexes.has(kind)) {
    const index = new Supercluster<MapItem>({ radius: 56, maxZoom: 14, minPoints: 3 });
    index.load(items.filter(i => kind === 'all' || (i.waterType ?? 'coastal') === kind).map(item => ({
      type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [item.longitude, item.latitude] }, properties: item,
    })));
    indexes.set(kind, index);
  }
  return indexes.get(kind)!;
}
