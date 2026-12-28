// Physical exposure for the accelerated research continuation. Use dry
// terrain for land, banks for rivers, and retain every live cohort at Y2.
import {gridFor} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {winterStock,catchment} from '../src/calibration.js'

const sum=a=>a.reduce((s,n)=>s+n,0)
const exposure=(years)=>years<3?.16:years<6?.07:years<12?.025:0
const lengths=[92,92,91,90]

// Both years include time spent attending children and fishing. Price
// these activities once by estimating gathering returns on net work-days.
export function fitEffort(world,histories,seasons){
  let start=0
  return lengths.map((n,q)=>{
    let gross=0,care=0,bank=0
    const weeks=[]
    for(const [y,h] of histories.entries()){
      const effort=[]
      for(let d=start;d<start+n;d++){
        const before=gross-care
        gross+=h[d].work
        const time=20+(365*y+d)*24
        for(const p of world.people)if(p.born<=time && (!p.died || time<p.died))
          care+=exposure((time-p.born)/8760)
        effort.push(gross-care-before-(h[d+1].bank-h[d].bank)/8)
      }
      for(let j=0;j<13;j++){
        const a=j*7,b=j===12?n:a+7
        const work=sum(effort.slice(a,b))
        if(work>0)weeks.push((sum(h[start+b].crops)-sum(h[start+a].crops))/(2400*work))
      }
      bank+=(h[start+n].bank-h[start].bank)/8
    }
    const net=gross-bank-care
    if(!(net>0 && net<=gross))throw Error('Missing effective gathering effort')
    const rate=seasons[q].rate*gross/net
    start+=n
    weeks.sort((a,b)=>a-b)
    // A lean camp can intensify collection toward a sustained weekly return
    // observed in this season, subject to the same local harvest ceiling.
    const upper=Math.max(rate,weeks[Math.floor(.75*weeks.length)])
    return {gross,care,bank,net,rate,upper}
  })
}

export function habitat(w,world,histories){
  const grid=gridFor(layoutFor(world.setup))
  const area=grid.cells.length*world.region.km**2
  if(!(area>0 && Math.abs(area-world.region.area)<1e-5))throw Error('Inconsistent dry land scale')
  const bankKm=grid.water.length*world.region.km
  // Two banks, 20 m of productive width across both. This effective
  // width is a scenario parameter and excludes the broad open channel.
  const hectares=bankKm/2*1000*20/10000
  if(!(hectares>0 && w.fish.length))throw Error('Missing river habitat')
  for(const r of w.fish){
    r.ha=hectares/w.fish.length
    const kg=r.grayling?.350:.1875
    r.referenceCapacity=Math.max(1,Math.round(40*r.ha/kg))
    r.capacity=Math.max(1,Math.round(50*r.ha/kg))
  }
  // Existing woodland assumption and winter densities. Do not equate the
  // deliberately identical founding census with a food-limited capacity.
  const woodland=area*.1
  const game=winterStock.map(n=>Math.round(n*woodland/catchment))
  for(const [i,n] of game.entries())w.baseline[i]=n
  const field=w.weekly.field.field
  const effort=fitEffort(world,histories,field.seasons)
  const patches=world.groves.map(g=>[g.x,g.z,g.kind])
  const plots=Array(15).fill(0)
  for(const [,,kind] of patches)plots[kind]++
  // Convert the measured weekly net replacement to per-km² flows. Apply
  // only the share inside occupied catchments to harvest requests. A patch
  // may serve several bands but each gram can only be claimed once.
  const positive=Array(15).fill(0)
  for(const season of field.seasons)for(const week of season.weeks)
    week.net.forEach((v,i)=>{positive[i]+=Math.max(0,v)})
  return {area,hectares,woodland,game,effort,patches,plots,
    productivity:positive.map(v=>v*2400/area)}
}

// Proportional competition at the individual patches. Group plants of one
// kind by their set of reachable camps. Rebuild only when settlement changes.
const maps=new WeakMap()
export function access(model,targets,km){
  const key=targets.map(r=>[r.i,r.c.x,r.c.z].join(':')).join('/')
  const cached=maps.get(model)
  if(cached?.key===key)return cached.groups
  const bins=model.plots.map(()=>new Map())
  for(const [x,z,i] of model.patches){
    const who=[]
    for(const [j,{c}] of targets.entries())if(Math.hypot(x-c.x,z-c.z)*km<=7)who.push(j)
    if(!who.length)continue
    const k=who.join('/')
    if(!bins[i].has(k))bins[i].set(k,{who,n:0})
    bins[i].get(k).n++
  }
  const groups=bins.map((m,i)=>{
    const a=Array.from(m.values())
    const count=sum(a.map(b=>b.n))
    return {a,count,total:model.plots[i]}
  })
  maps.set(model,{key,groups})
  return groups
}

// Split the weekly accessible supply between camps sharing the same
// catchment. Simultaneous claims cannot exceed either requests or stock.
export function allocate(field,targets,share,model,km){
  const groups=access(model,targets,km)
  const amounts=targets.map(()=>Array(15).fill(0))
  const residual=[],options=targets.map(()=>0)
  for(const [i,{a,count,total}] of groups.entries()){
    if(!total || !count || !share[i])continue
    const requests=targets.map(r=>r.request*share[i])
    for(const {who,n} of a){
      const demand=sum(who.map(j=>requests[j]))
      if(!demand)continue
      const available=field.stock[i]*n/total
      let left=available
      for(const j of who){
        const part=Math.min(requests[j]-amounts[j][i],available*requests[j]/demand)
        amounts[j][i]+=part
        left-=part
      }
      if(left>1e-9){
        residual.push({i,who,left})
        for(const j of who)options[j]+=left
      }
    }
  }
  // Redirect unused work only to locally reachable, in-season alternatives.
  // Normalise each camp's remaining effort before sharing contested patches.
  const fraction=targets.map((r,j)=>options[j]?Math.max(0,r.request-sum(amounts[j]))/options[j]:0)
  for(const {i,who,left} of residual){
    const scale=left/Math.max(1,sum(who.map(j=>fraction[j])))
    for(const j of who)amounts[j][i]+=scale*fraction[j]
  }
  return amounts
}

// A camp can open part-way through the fitting period. Only count observed
// days at that hearth. Use the same quarterly weights as seasonal.food.
export function occupiedExposure(histories,id){
  let days=0,weighted=0
  for(const h of histories){
    for(let d=1;d<=365;d++){
      if(!h[d].camps[id]?.[0])continue
      days++
      weighted+=d<=92?1:d<=184?1.35:d<=275?1.31:.87
    }
  }
  return {days,weighted}
}
