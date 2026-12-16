// Water types in the catalogue. Lakes and rivers are inland: they use the
// weather-evidence assessment, never the marine wave/tide model.
export const WATER_TYPES = ['coastal', 'lake', 'river']
export const isInlandWater = location => location?.waterType === 'lake' || location?.waterType === 'river'
