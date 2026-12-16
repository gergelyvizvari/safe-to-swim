// Twelve UK beaches were hand-written before the official catalogues were imported.
// Each duplicated an official bathing water (same beach, a few hundred metres apart),
// so they are merged into the official record. Old ids stay valid through this map,
// for saved favourites, the last selected location and existing links.
export const LEGACY_LOCATION_ALIASES = Object.freeze({
  brighton: 'ea-ukj2100-14950', // Brighton Central
  bournemouth: 'ea-ukk2101-19100', // Bournemouth Pier
  fistral: 'ea-ukk3106-32200', // Fistral North
  blackpool: 'ea-ukd4200-42300', // Blackpool Central
  'scarborough-south': 'ea-uke2206-07400', // Scarborough South Bay
  'whitley-bay': 'ea-ukc2203-04800', // Whitley Bay
  'llandudno-north': 'nrw-ukl1301-40300', // Llandudno North Shore
  'tenby-north': 'nrw-ukl1403-38100', // Tenby North
  'st-andrews-west': 'sepa-9316', // St Andrews (West Sands)
  portobello: 'sepa-4593', // Portobello (Central)
  aberdeen: 'sepa-233616', // Aberdeen
  'portrush-east': 'daera-30047', // Portrush Curran (East Strand)
})

export function resolveLocationId(id) {
  return typeof id === 'string' && Object.hasOwn(LEGACY_LOCATION_ALIASES, id) ? LEGACY_LOCATION_ALIASES[id] : id
}

export const DEFAULT_LOCATION_ID = LEGACY_LOCATION_ALIASES.brighton
