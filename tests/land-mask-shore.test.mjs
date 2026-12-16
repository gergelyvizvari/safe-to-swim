import test from 'node:test'
import { URL } from 'node:url'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { estimateLandMaskSeaBearing, estimateReviewedShoreChord, isLand } from '../scripts/lib/land-mask-shore.mjs'
import { shoreWindDirection } from '../shared/locationUtils.js'
const site={latitude:0,longitude:0,waterType:'coastal'}
const ring=[[-.01,0],[.01,0],[.01,.01],[-.01,.01],[-.01,0]]
const polygon=coordinates=>({geometry:{type:'MultiPolygon',coordinates}})
const line=coordinates=>({id:'shore',geometry:{type:'LineString',coordinates}})
const snapshot={land:[polygon([[ring]])],lines:[line([[-.002,0],[.002,0]])]}
test('land mask resolves unspecified line direction and meteorological offshore winds',()=>{
  for(const coordinates of [[[-.002,0],[.002,0]],[[.002,0],[-.002,0]]]) {
    const r=estimateLandMaskSeaBearing(site,{...snapshot,lines:[line(coordinates)]})
    assert.equal(r.seaBearing,180)
    assert.equal(isLand(r.waterProbe,snapshot.land),false)
    assert.equal(isLand(r.landProbe,snapshot.land),true)
    assert.equal(shoreWindDirection(0,r.seaBearing),'offshore')
    assert.equal(shoreWindDirection(180,r.seaBearing),'onshore')
  }
})
test('north-facing land-mask normal is zero rather than 360',()=>{
  const south=ring.map(([x,y])=>[x,-y]),r=estimateLandMaskSeaBearing(site,{...snapshot,land:[polygon([[south]])]})
  assert.equal(r.seaBearing,0)
  assert.equal(shoreWindDirection(359,r.seaBearing),'onshore')
})
test('polygon holes and separate islands are classified independently',()=>{
  const hole=[[-.001,.001],[.001,.001],[.001,.003],[-.001,.003],[-.001,.001]]
  const features=[polygon([[ring,hole],[[[.02,0],[.03,0],[.03,.01],[.02,.01],[.02,0]]]])]
  assert.equal(isLand([0,.002],features),false)
  assert.equal(isLand([0,.005],features),true)
  assert.equal(isLand([.025,.005],features),true)
  assert.equal(isLand([.015,.005],features),false)
})
test('missing masks, same-side probes, inland sites and invalid coordinates cannot create bearings',()=>{
  assert.equal(estimateLandMaskSeaBearing(site,{lines:snapshot.lines}).reason,'missing-land-or-shore-geometry')
  assert.equal(estimateLandMaskSeaBearing(site,{...snapshot,lines:[line([[-.002,.005],[.002,.005]])]}).seaBearing,undefined)
  for(const estimator of [estimateLandMaskSeaBearing,estimateReviewedShoreChord]) {
    assert.equal(estimator({...site,waterType:'lake'},snapshot).reason,'not-coastal')
    assert.equal(estimator({...site,latitude:NaN},snapshot).reason,'invalid-coordinate')
  }
})
test('explicit reviewed chord uses a continuous polygon boundary and checks both sides',()=>{
  const r=estimateReviewedShoreChord(site,snapshot)
  assert.equal(r.seaBearing,180)
  assert.equal(isLand(r.waterProbe,snapshot.land),false)
  assert.equal(isLand(r.landProbe,snapshot.land),true)
  assert.equal(estimateReviewedShoreChord(site,{land:[]}).reason,'no-local-land-boundary')
})
test('Corsican estimates reproduce local water/land sides; ambiguous lagoon site remains unassigned',()=>{
  const snapshot=JSON.parse(readFileSync(new URL('../data/shorelines/2026-12-16-corsica-shom.json',import.meta.url)))
  const dataset=JSON.parse(readFileSync(new URL('../public/data/shore-orientations.json',import.meta.url)))
  const rows=dataset.locations.filter(x=>x.shoreOrientation.sourceId==='fr-shom-ign-limtm')
  assert.equal(rows.length,14)
  assert.ok(!rows.some(x=>x.locationId==='eea-FRM022B251M02B025'))
  for(const r of rows){const local=snapshot.sites.find(x=>x.locationId===r.locationId),p=r.shoreOrientation
    assert.equal(isLand(p.waterProbe,local.land),false,r.locationId)
    assert.equal(isLand(p.landProbe,local.land),true,r.locationId)
  }
})
