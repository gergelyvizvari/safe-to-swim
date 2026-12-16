import { isInlandWater } from './waterTypes.js'
import { withShoreOrientation } from './shoreOrientations.js'
import { EUROPEAN_BATHING_WATERS } from './europeanBathingWaters.generated.js'
import { OFFICIAL_BATHING_WATERS } from './bathingWaters.generated.js'
import { getLocationNameRecord } from './locationNames.js'
import { DEFAULT_LOCATION_ID, resolveLocationId } from './locationAliases.js'

// Curated extras for the featured beaches, keyed by official id. The names the
// beaches used to have here stay searchable as aliases.
const FEATURED_EXTRAS = {
  'ea-ukj2100-14950': { legacyName: 'Brighton Beach', hasDetailedMap: true, rnliUrl: 'https://rnli.org/find-my-nearest/lifeguarded-beaches/brighton-beach' },
  'ea-ukk2101-19100': { legacyName: 'Bournemouth Beach' },
  'ea-ukk3106-32200': { legacyName: 'Fistral Beach' },
  'ea-ukd4200-42300': { legacyName: 'Blackpool Beach' },
  'ea-uke2206-07400': { legacyName: 'Scarborough South Bay' },
  'ea-ukc2203-04800': { legacyName: 'Whitley Bay' },
  'nrw-ukl1301-40300': { legacyName: 'Llandudno North Shore' },
  'nrw-ukl1403-38100': { legacyName: 'Tenby North Beach' },
  'sepa-9316': { legacyName: 'St Andrews West Sands' },
  'sepa-4593': { legacyName: 'Portobello Beach' },
  'sepa-233616': { legacyName: 'Aberdeen Beach' },
  'daera-30047': { legacyName: 'Portrush East Strand' },
}

function withFeaturedExtras(location) {
  const extras = FEATURED_EXTRAS[location.id]
  if (!extras) return location
  const { legacyName, ...rest } = extras
  const record = getLocationNameRecord(location)
  const aliases = record?.aliases ?? []
  return { ...location, ...rest, nameRecord: { ...(record ?? { nativeLanguage: 'en', names: {} }), aliases: aliases.includes(legacyName) || legacyName === location.name ? aliases : [...aliases, legacyName] } }
}

const INLAND_BATHING_WATER_IDS = new Set([
  'sepa-200305', // Dores, Loch Ness
  'sepa-366986', // Loch Morlich
  'sepa-125079', // Luss Bay, Loch Lomond
  'nrw-ukl1302-40550', // Marine Lake, Rhyl
])

export const OFFICIAL_LOCATIONS = OFFICIAL_BATHING_WATERS.map((location) => ({
  ...location,
  // SEPA lists this Loch Ness bathing site only as Dores.
  name: location.id === 'sepa-200305' ? 'Loch Ness – Dores' : location.name,
  waterType: INLAND_BATHING_WATER_IDS.has(location.id) ? 'lake' : (location.waterType ?? 'coastal'),
  marineModelSupported: !isInlandWater(location) && !INLAND_BATHING_WATER_IDS.has(location.id),
}))

export const COASTAL_LOCATIONS = [...OFFICIAL_LOCATIONS, ...EUROPEAN_BATHING_WATERS].map(location => withShoreOrientation(withFeaturedExtras(location)))

export const FEATURED_LOCATIONS = Object.keys(FEATURED_EXTRAS).map(id => COASTAL_LOCATIONS.find(location => location.id === id))

export const DEFAULT_LOCATION = COASTAL_LOCATIONS.find(location => location.id === DEFAULT_LOCATION_ID)

export function findCoastalLocation(locationId) {
  const id = resolveLocationId(locationId)
  return COASTAL_LOCATIONS.find((location) => location.id === id) ?? DEFAULT_LOCATION
}

export function findNearestCoastalLocation(latitude, longitude) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return DEFAULT_LOCATION

  return COASTAL_LOCATIONS.reduce((nearest, location) => (
    distanceToCoastalLocation(latitude, longitude, location) < distanceToCoastalLocation(latitude, longitude, nearest) ? location : nearest
  ), DEFAULT_LOCATION)
}

export function distanceToCoastalLocation(latitude, longitude, location) {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !location) return null
  const toRadians = (degrees) => degrees * Math.PI / 180
  const latitudeDelta = toRadians(location.latitude - latitude)
  const longitudeDelta = toRadians(location.longitude - longitude)
  const firstLatitude = toRadians(latitude)
  const secondLatitude = toRadians(location.latitude)
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(firstLatitude) * Math.cos(secondLatitude) * Math.sin(longitudeDelta / 2) ** 2
  const angularDistance = 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  return 6371 * angularDistance
}

export function circularDistance(first, second) {
  return Math.abs(((first - second + 540) % 360) - 180)
}

export function isOffshoreWind(windDirection, seaBearing, tolerance = 55) {
  if (!Number.isFinite(windDirection) || !Number.isFinite(seaBearing)) return null
  const offshoreWindSource = (seaBearing + 180) % 360
  return circularDistance(windDirection, offshoreWindSource) <= tolerance
}
