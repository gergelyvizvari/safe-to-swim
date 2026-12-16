import { NON_BATHING_WATERS, findNonBathingWaters } from '../shared/nonBathingWaters.js'

// Which known non-bathing waters the picker map shows for the current filters.
export function visibleNonBathingWaters(query = '', country = '', waterType = 'all') {
  if (waterType !== 'all' && waterType !== 'lake' && waterType !== 'river') return []
  const waters = query.trim() ? findNonBathingWaters(query) : NON_BATHING_WATERS
  return waters.filter(water => !country || water.nation === country)
}
