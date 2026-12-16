import test from 'node:test'
import { URLSearchParams } from 'node:url'
import assert from 'node:assert/strict'
import { LEGACY_LOCATION_ALIASES, resolveLocationId } from '../shared/locationAliases.js'
import { COASTAL_LOCATIONS, FEATURED_LOCATIONS, DEFAULT_LOCATION, findCoastalLocation } from '../shared/coastalLocations.js'
import { normalizeFavourites } from '../shared/favourites.js'
import { searchCatalogue, parseSearch } from '../server/catalogue.js'
import { distanceToCoastalLocation } from '../shared/locationUtils.js'

test('every retired duplicate points at a nearby official record in the same nation', () => {
  const ids = new Set(COASTAL_LOCATIONS.map(location => location.id))
  for (const [legacy, official] of Object.entries(LEGACY_LOCATION_ALIASES)) {
    assert.equal(ids.has(legacy), false, legacy)
    assert.ok(ids.has(official), official)
    assert.equal(resolveLocationId(legacy), official)
  }
  assert.equal(resolveLocationId('eea-HUBW_01901'), 'eea-HUBW_01901')
  assert.equal(resolveLocationId('toString'), 'toString')
  assert.deepEqual(FEATURED_LOCATIONS.map(l => l.id), Object.values(LEGACY_LOCATION_ALIASES))
  for (const location of FEATURED_LOCATIONS) assert.ok(location.source, location.id)
  assert.equal(DEFAULT_LOCATION.id, 'ea-ukj2100-14950')
  assert.equal(findCoastalLocation('brighton').hasDetailedMap, true)
  const portrush = findCoastalLocation('portrush-east')
  assert.ok(distanceToCoastalLocation(portrush.latitude, portrush.longitude, findCoastalLocation('daera-30047')) < 0.01)
})

test('old names stay searchable and old favourites move to the official record', async () => {
  const result = await searchCatalogue(parseSearch(new URLSearchParams('q=Portobello Beach&limit=3')))
  assert.equal(result.items[0].id, 'sepa-4593')
  const saved = normalizeFavourites([
    { id: 'brighton', name: 'Brighton Beach', nation: 'England' },
    { id: 'ea-ukj2100-14950', name: 'Brighton Central', nation: 'England' },
  ])
  assert.deepEqual(saved.map(item => item.id), ['ea-ukj2100-14950'])
})

test('database merge plan features the official row and only deactivates the duplicate', async () => {
  const { mergePlan } = await import('../scripts/merge-legacy-duplicates.mjs')
  const official = Object.values(LEGACY_LOCATION_ALIASES).map(id => ({ id, active: true, featured: false, metadata: { source: 'x', nameRecord: null } }))
  const legacy = Object.keys(LEGACY_LOCATION_ALIASES).map(id => ({ id, active: true, featured: true, metadata: { seaBearing: 90 } }))
  const plan = mergePlan(legacy, official)
  const brighton = plan.find(step => step.legacyId === 'brighton')
  assert.equal(brighton.official.featured, true)
  assert.equal(brighton.official.metadata.hasDetailedMap, true)
  assert.deepEqual(brighton.official.metadata.nameRecord.aliases, ['Brighton Beach'])
  assert.deepEqual(brighton.legacy, { active: false, featured: false, metadata: { seaBearing: 90, mergedInto: 'ea-ukj2100-14950' } })
  assert.throws(() => mergePlan(legacy, official.slice(1)))
})
