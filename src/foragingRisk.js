// AJ field experiments. All distances in the rules are in kilometres.
import {clearPath,dist,move} from './island.js'

// Fixed for an observer, animal and hour. Re-evaluating the same scene
// cannot buy a second observation or advance the world's random stream.
function sample(w,p,a){
  let x=w.origin^Math.imul(w.time,0x9e3779b9)^Math.imul(a.uid,0x85ebca6b)^Math.imul(p.id,0xc2b2ae35)
  x=Math.imul(x^(x>>>16),0x7feb352d)
  return ((x^(x>>>15))>>>0)/4294967296
}

export function visibleGame(w,p,a,gap,patches){
  const n=w.adaptation.stats,km=gap*w.region.km
  // Local woody food patches are a proxy for visual obstruction.
  const wooded=patches(w,a).some(g=>(g.kind===5||g.kind===8||g.kind===14||g.kind===4||
    g.kind===6||g.kind===7||g.kind===9) && dist(a,g)*w.region.km<.35)
  const day=w.time%24>=6 && w.time%24<20
  const scale=(wooded?.123:.30)*(day?1:.5)
  n.sightChecks++
  if(wooded)n.woodChecks++
  if(sample(w,p,a)>=Math.exp(-km/scale))return false
  n[wooded?'woodSeen':'openSeen']++
  n.seenKm+=km
  return true
}

// Only animals that observed the strike remember its location. Two recent
// places suffice. A repeated scare refreshes the memory for twice as long.
export function rememberRisk(w,a,site){
  const n=w.adaptation.stats
  const list=(a.dangerSites??[]).filter(s=>s.until>w.time)
  const same=list.findIndex(s=>dist(s,site)*w.region.km<.8)
  if(same>=0){list.splice(same,1);n.repeatWarnings++}
  n.warnings++
  list.push({x:site.x,z:site.z,until:w.time+(a.kind===0?23:26)*(same>=0?2:1)})
  a.dangerSites=list.slice(-2)
}

export function avoidRisk(w,a,patches){
  const sites=a.dangerSites
  if(!sites.some(s=>s.until>w.time)){delete a.dangerSites;return false}
  if(a.condition<.65 || a.flee>w.time || a.dependent(w.time) || a.waterhole || a.mate)return false
  const unsafe=point=>sites.some(s=>s.until>w.time && dist(point,s)*w.region.km<1)
  if(!unsafe(a) && !(a.dest && unsafe(a.dest)) && !(a.shift && unsafe(a.shift)))return false
  let best,score=0
  for(const g of patches(w,a)){
    const gap=dist(a,g)
    if(gap>12 || gap<1 || g.browse<=0 || unsafe(g) || !clearPath(a,g))continue
    const value=g.browse/(gap+2)
    if(value>score){best=g;score=value}
  }
  if(!best)return false
  if(a.shift && unsafe(a.shift))delete a.shift
  a.dest={x:best.x,z:best.z}
  move(a,a.dest,a.pace)
  w.adaptation.stats.detours++
  return true
}

// Age, apparent sex and visible signs of reproduction, not future fecundity.
// A near-term female or one visibly accompanied by dependent young can
// still be taken in an emergency. This preference is a scenario assumption.
export function hunterPreference(w,p,a,local){
  const n=w.adaptation.stats
  n.choiceChecks++
  const years=(w.time-a.born)/8760
  if(a.sex && p.hunger<70 && w.tribes[p.tribe].food>=w.tribes[p.tribe].size &&
     dist(p,a)*w.region.km<=.6 && (a.pregnancy?.due-w.time<21*24 ||
       local.some(b=>!b.dead && b.kind===a.kind && b.parents[0]===a.uid &&
         b.dependent(w.time) && dist(a,b)*w.region.km<.25 && clearPath(p,b)))){
    n.choicePasses++
    return 0
  }
  if(years<1)return .75
  if(years>=.75*a.profile.life)return .9
  return a.kind===1 && !a.sex ? .85 : 1.15
}

export function packPreference(w,a,number){
  w.adaptation.stats.wolfRanks++
  if(w.time-a.born<8760)return 1.25
  if(!a.sex && number<3 && w.time-a.born>=2*8760)return .75
  return 1
}

// Personal encounter history, never a global prey census. Discount repeat
// sightings of the same animal within a day. Only real searches contribute.
export function recordSearch(w,p,game){
  const s=p.fieldSearch??={checks:0,rate:.25}
  if(s.at===w.time)return
  s.at=w.time
  const fresh=game && (s.last!==game.uid || w.time-s.seen>=24)
  if(fresh){s.last=game.uid;s.seen=w.time}
  s.rate+=(Number(!!fresh)-s.rate)/24
  s.checks++
  w.adaptation.stats.foodChecks++
}

export function dietShift(w,p,options){
  const s=p.fieldSearch
  if(!s || s.checks<12 || s.rate>=.15 || p.load || p.expedition || p.thirst>=80 || p.energy<25)return
  const n=w.adaptation.stats
  const shift=1-s.rate/.15
  n.leanChecks++
  for(const o of options){
    if(o[0]==='fish'){o[1]*=1+.4*shift;n.fishBoost++}
    if(o[0]==='forage'){o[1]*=1+.25*shift;n.plantBoost++}
    if(o[0]==='hunt' && o[3]?.kind===2){o[1]*=1+.5*shift;n.smallBoost++}
  }
}
