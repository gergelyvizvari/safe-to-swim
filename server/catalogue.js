import { findNonBathingWaters } from '../shared/nonBathingWaters.js'
import { WATER_TYPES, isInlandWater } from '../shared/waterTypes.js'
import { locationSearchScore } from '../shared/locationSearch.js'
import { hasDatabase, database, rpc } from './supabase.js'
import { initialBindings, publicBindings } from './sourceRegistry.js'
import { distanceToCoastalLocation } from '../shared/locationUtils.js'
import { resolveLocationId } from '../shared/locationAliases.js'

const localCatalogue = () => import('../shared/coastalLocations.js')

export function parseSearch(params) {
  const number = (key, fallback, min, max) => {
    if (!params.has(key)) return fallback
    const value = Number(params.get(key))
    if (!params.get(key)?.trim() || !Number.isFinite(value) || value < min || value > max) throw new Error('Invalid query')
    return value
  }
  const kind = params.get('kind') ?? 'all'
  if (kind !== 'all' && !WATER_TYPES.includes(kind)) throw new Error('Invalid query')
  const query = (params.get('q') ?? '').trim()
  if (query.length > 200) throw new Error('Invalid query')
  const result = { query, kind, country: params.get('country') ?? '',
    page_offset: number('offset', 0, 0, 1000000), page_size: number('limit', 80, 1, 500),
    west: number('west', null, -180, 180), east: number('east', null, -180, 180), south: number('south', null, -90, 90), north: number('north', null, -90, 90),
    near_lat: number('lat', null, -90, 90), near_lon: number('lon', null, -180, 180), featured_only: params.get('featured') === 'true' }
  if (!Number.isInteger(result.page_offset) || !Number.isInteger(result.page_size)) throw new Error('Invalid query')
  const bounds = [result.west,result.east,result.south,result.north]
  if (bounds.some(v => v !== null) && (bounds.some(v => v === null) || result.west > result.east || result.south > result.north)) throw new Error('Invalid query')
  if ((result.near_lat === null) !== (result.near_lon === null)) throw new Error('Invalid query')
  return result
}

const noticesFor = query => findNonBathingWaters(query).map(({ id, name, nation, latitude, longitude, reason, source }) => ({ id, name, nation, latitude, longitude, reason, source }))

export async function searchCatalogue(options) {
  if (hasDatabase() && !options.query) return rpc('search_locations', options)
  const { COASTAL_LOCATIONS, FEATURED_LOCATIONS } = await localCatalogue()
  const featured = new Set(FEATURED_LOCATIONS.map(l => l.id))
  const catalogue = hasDatabase() ? await getMapCatalogue() : COASTAL_LOCATIONS
  const scores = new Map()
  const items = catalogue.filter(l => (options.kind === 'all' || (l.waterType ?? 'coastal') === options.kind)
    && (!options.country || l.nation === options.country)
    && (!options.featured_only || featured.has(l.id))
    && (scores.set(l.id, locationSearchScore(l, options.query)), Number.isFinite(scores.get(l.id)))
    && (options.west === null || l.longitude >= options.west && l.longitude <= options.east && l.latitude >= options.south && l.latitude <= options.north))
  items.sort((a,b) => options.near_lat !== null
    ? distanceToCoastalLocation(options.near_lat,options.near_lon,a) - distanceToCoastalLocation(options.near_lat,options.near_lon,b)
    : scores.get(a.id) - scores.get(b.id) || Number(featured.has(b.id)) - Number(featured.has(a.id)) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  return { total: items.length, items: items.slice(options.page_offset, options.page_offset + options.page_size), nations: [...new Set(catalogue.map(l => l.nation))].sort(), notices: noticesFor(options.query) }
}

export async function getLocation(requestedId) {
  const id = resolveLocationId(requestedId)
  if (hasDatabase()) {
    // Independent lookups run in parallel: three sequential round trips made detail loads take ~1.4 s.
    const [rows, bindings, classifications] = await Promise.all([
      database(`locations?id=eq.${encodeURIComponent(id)}&active=eq.true&limit=1`),
      getBindings(id),
      database(`annual_classifications?location_id=eq.${encodeURIComponent(id)}&order=year.desc&limit=1`),
    ])
    if (!rows[0]) return null
    const row = rows[0]
    const annual = classifications[0]
    return { ...row.metadata, id: row.id, name: row.name, area: row.area, nation: row.nation, latitude: row.latitude, longitude: row.longitude, waterType: row.water_type,
      ...(annual ? { classification: annual.classification, classificationYear: annual.year, source: annual.source_id } : {}),
      marineModelSupported: !isInlandWater({ waterType: row.water_type }) && bindings.some(b => b.data_type === 'marine' && b.target.source.adapter === 'open_meteo_marine'), sources: publicBindings(bindings) }
  }
  const { COASTAL_LOCATIONS } = await localCatalogue()
  const location = COASTAL_LOCATIONS.find(l => l.id === id)
  if (!location) return null
  // Preserve the existing, explicitly labelled nearby annual-classification association.
  const { getWaterQualityForLocation } = await import('../shared/waterQuality.js')
  return { ...location, waterQuality: getWaterQualityForLocation(location, COASTAL_LOCATIONS), sources: publicBindings(initialBindings(location)) }
}

export async function getBindings(id) {
  if (hasDatabase()) {
    const rows = await database(`location_sources?location_id=eq.${encodeURIComponent(id)}&enabled=eq.true&select=*,target:source_targets(*,source:data_sources(*))&order=priority.asc`)
    return rows.filter(b => b.target.source.enabled)
  }
  const { COASTAL_LOCATIONS } = await localCatalogue()
  const location = COASTAL_LOCATIONS.find(l => l.id === id)
  return location ? initialBindings(location) : []
}

const MAP_PAGE_SIZE = 1000
const MAP_PARALLEL_PAGES = 8
let mapIndex
let mapIndexExpires = 0
export async function getMapCatalogue() {
  if (!mapIndex || Date.now() > mapIndexExpires) {
    mapIndexExpires = Date.now() + 300000
    mapIndex = (async () => {
      let items
      if (hasDatabase()) {
        items = []
        // Pages are fetched several at a time: ~22 sequential 1000-row requests took ~13 s on a cold start.
        // Rows are ordered by id and the catalogue changes only on import, so offset pages are stable.
        const select = 'id,name,area,nation,latitude,longitude,water_type,nameRecord:metadata->nameRecord,seaBearing:metadata->seaBearing,shoreOrientation:metadata->shoreOrientation'
        const page = offset => database(`locations?active=eq.true&select=${select}&order=id&limit=${MAP_PAGE_SIZE}&offset=${offset}`)
        for (let start = 0, done = false; !done; start += MAP_PAGE_SIZE * MAP_PARALLEL_PAGES) {
          const pages = await Promise.all(Array.from({ length: MAP_PARALLEL_PAGES }, (_, i) => page(start + i * MAP_PAGE_SIZE)))
          for (const rows of pages) {
            items.push(...rows.map(({ water_type, ...row }) => ({ ...row, waterType: water_type })))
            if (rows.length < MAP_PAGE_SIZE) { done = true; break }
          }
        }
      } else {
        const { COASTAL_LOCATIONS } = await localCatalogue()
        items = COASTAL_LOCATIONS.map(({ id, name, area, nation, latitude, longitude, waterType, seaBearing, shoreOrientation }) => ({ id, name, area, nation, latitude, longitude, waterType, seaBearing, shoreOrientation }))
      }
      return items
    })().catch(error => { mapIndex = null; throw error })
  }
  return mapIndex
}
