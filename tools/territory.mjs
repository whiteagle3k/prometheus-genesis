// Fixed patch ownership. A tile's dry area is shared by the food patches
// it contains. Bin patches with identical access for all possible hearths,
// including vacant springs. Never re-bin stock when a family moves.
import {gridFor,bounds} from '../src/island.js'
import {layoutFor} from '../src/earth.js'

const key=c=>c.x+':'+c.z
const sum=a=>a.reduce((s,n)=>s+n,0)
const radius=7,core=5.5
export function territory(w,mode){
  const fit=w.weekly.catchment,km=w.region.km
  const cells=gridFor(layoutFor(w.setup)).cells
  const width=2*bounds.x+1
  const tile=(x,z)=>Math.floor(x*km/2)+':'+Math.floor(z*km/2)
  const land=new Map()
  for(const id of cells){
    const t=tile(id%width-bounds.x,Math.floor(id/width)-bounds.z)
    land.set(t,(land.get(t)??0)+km*km)
  }
  if(Math.abs(sum([...land.values()])-fit.area)>1e-5)throw Error('Dry area mismatch')
  const counts=new Map()
  for(const [x,z] of fit.patches){
    const t=tile(x,z)
    counts.set(t,(counts.get(t)??0)+1)
  }
  const sites=[...new Map([...w.camps,...w.social.sites].map(c=>[key(c),c])).values()]
  const bins=fit.plots.map(()=>new Map())
  for(const [x,z,i] of fit.patches){
    const t=tile(x,z),area=mode==='patches' || mode==='pooled'?1:(land.get(t)??0)/counts.get(t)
    if(!area)continue
    const reach=sites.map(c=>{
      const distance=km*Math.hypot(c.x-x,c.z-z)
      return distance>radius?0:distance>core?1:2
    })
    const code=reach.join('')
    if(!bins[i].has(code))bins[i].set(code,{reach,area:0})
    bins[i].get(code).area+=area
  }
  const field=w.weekly.field.field
  const groups=bins.map((b,i)=>{
    const rows=[...b.values()],total=sum(rows.map(r=>r.area))
    if(!total && field.capacity[i])rows.push({reach:sites.map(()=>0),area:0})
    for(const r of rows){
      const f=total?r.area/total:1
      r.capacity=field.capacity[i]*f
      r.stock=field.stock[i]*f
    }
    return rows
  })
  return new Grounds(sites,groups,['pooled','patches','land'].includes(mode)?1:core/radius,mode==='pooled')
}

export class Grounds{
  constructor(sites,groups,edge=core/radius,pooled=false){
    this.pooled=pooled
    this.edge=edge
    this.index=new Map(sites.map((c,i)=>[key(c),i]))
    this.groups=groups
    this.peak=0
  }
  site(c){
    const i=this.index.get(key(c))
    if(i==null)throw Error('Unknown spring')
    return i
  }
  survey(c){
    const j=this.site(c)
    let area=0,food=0
    for(const rows of this.groups)for(const r of rows)if(r.reach[j]){
      area+=r.area
      food+=r.stock*(r.reach[j]===2?1:this.edge)
    }
    return {area,food}
  }
  // The measured seasonal net increment enters exactly once, in proportion
  // to unfilled capacity. Losses come from standing stock. No weekly pooling.
  harvest(field,targets,share){
    const ids=targets.map(t=>this.site(t.c)),code=ids.join(',')
    const changed=this.code!==code
    this.code=code
    const amounts=targets.map(()=>share.map(()=>0))
    const left=targets.map(r=>r.request),options=targets.map(()=>0)
    const residual=[]
    for(let i=0;i<this.groups.length;i++){
      const rows=this.groups[i]
      let total=0
      for(const row of rows)total+=row.stock
      const delta=field.stock[i]-total
      const fraction=delta>0?Math.min(1,delta/Math.max(1e-12,field.capacity[i]-total)):
        total?Math.max(-1,delta/total):0
      let renewed=0
      for(const row of rows){
        // Short control only. Keep the new order of claims but restore
        // the old weekly redistribution of each plant type.
        if(this.pooled && field.capacity[i])row.stock=field.stock[i]*row.capacity/field.capacity[i]
        else row.stock+=fraction*(fraction>0?row.capacity-row.stock:row.stock)
        renewed+=row.stock
        if(changed)row.users=ids.flatMap((id,j)=>row.reach[id]?[{j,eff:row.reach[id]===2?1:this.edge}]:[])
        if(!row.stock || !share[i] || !row.users.length)continue
        let demand=0
        for(const {j,eff} of row.users)demand+=Math.max(0,targets[j].request*share[i]-amounts[j][i])*eff
        const scale=demand?Math.min(1,row.stock/demand):0
        for(const {j,eff} of row.users){
          const take=Math.min(left[j]*eff,Math.max(0,targets[j].request*share[i]-amounts[j][i])*eff*scale)
          amounts[j][i]+=take
          left[j]=Math.max(0,left[j]-take/eff)
          row.stock=Math.max(0,row.stock-take)
        }
        if(row.stock>1e-9){
          residual.push({row,i})
          for(const {j} of row.users)options[j]+=row.stock
        }
      }
      const error=Math.abs(renewed-field.stock[i])
      if(!(error<1e-6))throw Error('Territory balance')
      this.peak=Math.max(this.peak,error)
    }
    // Substitute in-season plants within the remaining effort budget.
    const ratios=left.map((n,j)=>options[j]?n/options[j]:0)
    for(const {row,i} of residual){
      let demand=0
      for(const {j,eff} of row.users)demand+=ratios[j]*eff
      const scale=row.stock/Math.max(1,demand)
      for(const {j,eff} of row.users){
        const take=scale*ratios[j]*eff
        amounts[j][i]+=take
        row.stock=Math.max(0,row.stock-take)
      }
    }
    return amounts
  }
}

// Move linked households, including children and dependants. Test the
// smaller groups before committing a split. Work already on relief stays.
export function households(w,band){
  const groups=new Map(band.map(p=>[p.id,new Set([p])]))
  const away=new Set(w.weekly.relief.trips.flatMap(t=>t.crew))
  for(const p of band){
    const under=(w.time-p.born)<18*8760
    const links=[p.partner]
    if(under)links.push(p.carer,p.guardian,...p.parents)
    for(const id of links){
      const other=groups.get(id),own=groups.get(p.id)
      if(!other || other===own)continue
      for(const q of other){own.add(q);groups.set(q.id,own)}
    }
  }
  const units=[...new Set(groups.values())].filter(u=>![...u].some(p=>away.has(p.id)))
  units.sort((a,b)=>b.size-a.size)
  const party=[]
  for(const u of units)if(party.length+u.size<=Math.ceil(band.length/2))party.push(...u)
  return party.length>=5 && band.length-party.length>=6?party:[]
}

export function found(w,band,c,site,strained,viable){
  const adults=band.filter(p=>w.time-p.born>=18*8760).length
  const crowded=band.length>=60 || adults>=28 || band.length>18 && (strained || band.length>c.potential)
  if(!crowded || (c.store+c.dried)*90<2*band.length)return
  const to=w.weekly.catchment.grounds.survey(site)
  const from=w.weekly.catchment.grounds.survey(c)
  const party=households(w,band)
  const remaining=band.filter(p=>!party.includes(p))
  if(!party.length || to.food<party.length*7 || from.food<remaining.length*7 ||
    !viable(w,party,site.potential) || !viable(w,remaining,c.potential))return
  return party
}
