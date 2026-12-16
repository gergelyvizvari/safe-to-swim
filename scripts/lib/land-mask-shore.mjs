import { estimateSeaBearing } from './shore-orientation.mjs'
function inRing([x,y], ring) {
  let inside=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[i],b=ring[j]
    if((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside
  }
  return inside
}
export function isLand(point, features) {
  return features.some(f => {
    const polygons=f.geometry?.type==='MultiPolygon'?f.geometry.coordinates:f.geometry?.type==='Polygon'?[f.geometry.coordinates]:[]
    return polygons.some(p=>p.length && inRing(point,p[0]) && !p.slice(1).some(r=>inRing(point,r)))
  })
}
// GeoJSON shoreline direction is unspecified. Establish each segment's land
// side from the accompanying land polygons before using the shared local-normal
// estimator. Ambiguous probes are excluded, never assigned an assumed direction.
export function estimateLandMaskSeaBearing(site, snapshot, options={}) {
  if(!snapshot?.land?.length || !snapshot?.lines?.length)return {reason:'missing-land-or-shore-geometry'}
  const sx=111320*Math.cos(site.latitude*Math.PI/180),elements=[]
  for(const f of snapshot.lines) {
    const lines=f.geometry?.type==='MultiLineString'?f.geometry.coordinates:f.geometry?.type==='LineString'?[f.geometry.coordinates]:[]
    for(const line of lines)for(let i=1;i<line.length;i++) {
      let a=line[i-1],b=line[i]
      if(![...a,...b].every(Number.isFinite))continue
      const dx=(b[0]-a[0])*sx,dy=(b[1]-a[1])*111320,length=Math.hypot(dx,dy)
      if(length<1)continue
      const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]
      const left=[mid[0]-dy/length*10/sx,mid[1]+dx/length*10/111320]
      const right=[mid[0]+dy/length*10/sx,mid[1]-dx/length*10/111320]
      const leftLand=isLand(left,snapshot.land),rightLand=isLand(right,snapshot.land)
      if(leftLand===rightLand)continue
      if(!leftLand)[a,b]=[b,a]
      elements.push({type:'way',id:f.id,tags:{natural:'coastline'},geometry:[{lon:a[0],lat:a[1]},{lon:b[0],lat:b[1]}]})
    }
  }
  const result=estimateSeaBearing(site,elements,options)
  if(!Number.isFinite(result.seaBearing))return result
  const angle=result.seaBearing*Math.PI/180,p=result.shorePoint
  const point=sign=>[p.longitude+sign*Math.sin(angle)*30/sx,p.latitude+sign*Math.cos(angle)*30/111320]
  const waterProbe=point(1),landProbe=point(-1)
  if(isLand(waterProbe,snapshot.land)||!isLand(landProbe,snapshot.land))return {reason:'ambiguous-local-land-mask'}
  return {...result,method:'land-mask-verified-length-weighted-local-normal',featureIds:result.wayIds,waterProbe,landProbe}
}
// Explicit local-map review only: a chord along the nearest continuous land
// boundary avoids merging a beach with detached rocks or nearby harbour walls.
export function estimateReviewedShoreChord(site, snapshot, {halfLength=60}={}) {
  if((site.waterType??'coastal')!=='coastal')return {reason:'not-coastal'}
  if(![site.latitude,site.longitude].every(Number.isFinite)||Math.abs(site.latitude)>=85||Math.abs(site.longitude)>180)return {reason:'invalid-coordinate'}
  const sx=111320*Math.cos(site.latitude*Math.PI/180),sy=111320
  let nearest
  for(const f of snapshot.land??[])for(const poly of f.geometry.coordinates)for(let ri=0;ri<poly.length;ri++) {
    const ring=poly[ri],lengths=[],cumulative=[0]
    for(let i=1;i<ring.length;i++) {const a=ring[i-1],b=ring[i],dx=(b[0]-a[0])*sx,dy=(b[1]-a[1])*sy,len=Math.hypot(dx,dy);lengths.push(len);cumulative.push(cumulative.at(-1)+len);if(!len)continue
      const x=(a[0]-site.longitude)*sx,y=(a[1]-site.latitude)*sy,t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(len*len))),distance=Math.hypot(x+t*dx,y+t*dy)
      if(!nearest||distance<nearest.distance)nearest={ring,cumulative,lengths,index:i-1,t,distance,featureId:f.id,ringIndex:ri}
    }
  }
  if(!nearest||nearest.distance>150)return {reason:'no-local-land-boundary'}
  const n=nearest,total=n.cumulative.at(-1),offset=n.cumulative[n.index]+n.t*n.lengths[n.index]
  const at=value=>{value=((value%total)+total)%total;let i=n.cumulative.findIndex((c,i)=>i&&c>=value)-1;i=Math.max(0,i);const t=(value-n.cumulative[i])/n.lengths[i],a=n.ring[i],b=n.ring[i+1];return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]}
  const a=at(offset-halfLength),b=at(offset+halfLength),p=at(offset),dx=(b[0]-a[0])*sx,dy=(b[1]-a[1])*sy,len=Math.hypot(dx,dy)
  if(len<halfLength)return {reason:'folded-local-land-boundary'}
  let bearing=((Math.atan2(dy,-dx)*180/Math.PI)%360+360)%360
  const probe=(angle,sign)=>[p[0]+sign*Math.sin(angle*Math.PI/180)*30/sx,p[1]+sign*Math.cos(angle*Math.PI/180)*30/sy]
  if(isLand(probe(bearing,1),snapshot.land))bearing=(bearing+180)%360
  const waterProbe=probe(bearing,1),landProbe=probe(bearing,-1)
  if(isLand(waterProbe,snapshot.land)||!isLand(landProbe,snapshot.land))return {reason:'ambiguous-local-land-mask'}
  return {seaBearing:Math.round(bearing)%360,method:'manually-reviewed-local-land-boundary-chord',precision:'estimated',halfLengthMetres:halfLength,distanceMetres:Math.round(n.distance),featureId:n.featureId,ringIndex:n.ringIndex,shorePoint:{longitude:p[0],latitude:p[1]},chord:[a,b],waterProbe,landProbe}
}
