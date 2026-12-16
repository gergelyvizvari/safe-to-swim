import { normalizeSearch } from './locationSearch.js'

// Well-known waters that people search for but that are not designated bathing
// sites. A search that names one shows a notice instead of a silent empty list.
// Add an entry only with a public source showing its status.
export const NON_BATHING_WATERS = [
  {
    id: 'hu-szeged-feher-to',
    name: 'Fehér-tó (Szeged)',
    names: ['Fehér-tó', 'Fehértó', 'Szegedi Fehér-tó', 'Lake Fehér'],
    nation: 'Hungary',
    latitude: 46.33, longitude: 20.10,
    reason: 'protected',
    source: 'https://hu.wikipedia.org/wiki/Szegedi_Feh%C3%A9r-t%C3%B3',
  },
]

export function findNonBathingWaters(query) {
  const term = ` ${normalizeSearch(query)} `
  if (term.trim().length < 4) return []
  return NON_BATHING_WATERS.filter(water => water.names.some(name => term.includes(` ${normalizeSearch(name)} `)))
}
