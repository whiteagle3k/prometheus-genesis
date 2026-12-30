// One closed plant ledger for the entire valley. The central map is observed
// in the simulation. Both adjoining strips are synthetic, fixed before birth.
import {bounds,gridFor,rand} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {cellAt,stepKm} from '../web/settlement.mjs'
import {addBankFlow} from '../web/corridor.mjs'
import {digRoots} from './apprenticeship.mjs'
import {Grounds} from './territory.mjs'

const total=a=>a.reduce((s,n)=>s+n,0)
const key=c=>c.x+':'+c.z
export const ordinaryKm=5.5, maximumKm=7
export const band=d=>d<=ordinaryKm?2:d<=maximumKm?1:0

// Each donor patch has one stock even across the centre/strip boundary.
// A camp requests its recorded diet, then substitutes in-season foods.
// For each pass all claims are computed before any food is distributed.
export class Valley extends Grounds{
  constructor(sites,groups){
    super(sites,groups,ordinaryKm/maximumKm)
    this.roundoff={effort:0,walking:0,unspent:0}
    this.stats={joint:0,distant:0,walking:0,effort:0,unspent:0,weeks:0}
  }
  add(key,value){
    const part=value-this.roundoff[key],was=this.stats[key]
    this.stats[key]=was+part
    this.roundoff[key]=(this.stats[key]-was)-part
  }
  harvest(field,targets,share){
    const ids=targets.map(t=>this.site(t.c)),code=ids.join(',')
    const taken=targets.map(()=>share.map(()=>0))
    const left=targets.map(r=>r.request)
    if(!ids.length)return taken
    if(code!==this.code){
      this.code=code
      this.active=[]
      for(const [i,group] of this.groups.entries())for(const row of group){
        const users=[]
        for(const [j,id] of ids.entries())if(row.reach[id])
          users.push({j,eff:row.reach[id]===2?1:this.edge,claim:0})
        if(users.length)this.active.push({i,row,users})
      }
    }
    const stats=this.stats
    stats.weeks++
    this.add('effort',total(left))
    let walking=0
    for(const [i,group] of this.groups.entries()){
      let stock=0
      for(const row of group)stock+=row.stock
      const error=Math.abs(stock-field.stock[i])
      if(!(error<1e-6))throw Error('Patch total differs from plant inventory')
      this.peak=Math.max(this.peak,error)
    }
    const choices=this.active.filter(p=>share[p.i]>0 && p.row.stock>0)
    // Spend the ordinary work budget locally before incurring additional
    // travel. Keep the simultaneous, distance-weighted pilot for replay.
    for(const eff of this.pilot?[null]:[1,this.edge]){
      const budget=left.map(n=>Math.max(0,n))
      if(!budget.some(n=>n>1e-8))break
      for(const preferred of [true,false]){
        const weight=new Float64Array(ids.length*(preferred?share.length:1))
        for(const {i,row,users} of choices)for(const u of users)
          if(eff===null || u.eff===eff)weight[preferred?i*ids.length+u.j:u.j]+=row.stock*u.eff
        for(const {i,row,users} of choices){
          let demand=0
          for(const u of users){
            if(eff!==null && u.eff!==eff){u.claim=0;continue}
            const {j}=u
            const want=preferred?budget[j]*share[i]:Math.max(0,left[j])
            const pool=weight[preferred?i*ids.length+j:j]
            u.claim=pool?want*u.eff*row.stock*u.eff/pool:0
            demand+=u.claim
          }
          const scale=demand>row.stock?row.stock/demand:1
          for(const u of users)u.claim*=scale
        }
        for(const {i,row,users} of choices){
          let removed=0
          for(const {j,eff,claim} of users){
            taken[j][i]+=claim
            left[j]-=claim/eff
            if(eff<1){stats.distant+=claim;walking+=claim/eff-claim}
            removed+=claim
          }
          if(users.length>1)stats.joint+=removed
          if(row.stock+1e-7<removed)throw Error('Shared patch overdrawn')
          row.stock=Math.max(0,row.stock-removed)
        }
      }
    }
    if(left.some(n=>!(n>=-1e-7)))throw Error('Collection effort overdrawn')
    // Extra work made possible by digging can only go to residual local roots.
    if(targets[0]?.dig)this.add('effort',digRoots(this.active,targets,taken))
    this.add('walking',walking)
    this.add('unspent',total(left))
    return taken
  }
}

// Sample the central patch density by species over the exterior dry area.
// Coordinates are independent of settlement order and do not advance the
// household, weather or event streams. Tile areas are split between patches.
export function valleyGrounds(w){
  const fit=w.weekly.catchment,field=w.weekly.field.field,km=w.region.km
  const edge=(bounds.x+.5)*km,strip=9*5*stepKm**2
  const banks=[]
  for(const sign of [-1,1])for(let x=1;x<=9;x++)for(let z=-2;z<=2;z++)banks.push(cellAt(w,sign,x,z))
  const sites=[...new Map([...w.camps,...w.social.sites,...banks].map(c=>[key(c),c])).values()]
  // Keep the movement graph's IDs. Project its first node to the midpoint
  // of the first adjoining square, never on top of central dry land.
  const positions=sites.map(c=>c.outside?[Math.sign(c.x)*(edge+(c.column-.5)*stepKm),c.lateral*stepKm]:[c.x*km,c.z*km])
  const width=2*bounds.x+1,land=new Map()
  const tile=(x,z)=>Math.floor(x/2)+':'+Math.floor(z/2)
  for(const id of gridFor(layoutFor(w.setup)).cells){
    const t=tile((id%width-bounds.x)*km,(Math.floor(id/width)-bounds.z)*km)
    land.set(t,(land.get(t)??0)+km*km)
  }
  if(Math.abs(total([...land.values()])-fit.area)>1e-5)throw Error('Dry area mismatch')
  const groups=fit.plots.map(()=>[])
  const rng={seed:(w.origin^0x7d483619)>>>0}
  for(const side of [0,-1,1]){
    const scale=side?strip/fit.area:1,plots=[],count=new Map()
    function add(x,z,i,t){
      plots.push({x,z,i,t})
      count.set(t,(count.get(t)??0)+1)
    }
    if(!side)for(const [x,z,i] of fit.patches)add(x*km,z*km,i,tile(x*km,z*km))
    else for(const [i,n] of fit.plots.entries())for(let j=0;j<Math.round(n*scale);j++){
      const x=rand(rng)*9*stepKm,z=(rand(rng)-.5)*5*stepKm
      add(side*(edge+x),z,i,tile(x,z))
    }
    const bins=fit.plots.map(()=>new Map())
    for(const {x,z,i,t} of plots){
      const area=(side?4:(land.get(t)??0))/count.get(t)
      if(!area)continue
      const reach=positions.map(([a,b])=>band(Math.hypot(a-x,b-z)))
      const code=reach.join('')
      if(!bins[i].has(code))bins[i].set(code,{area:0,reach})
      bins[i].get(code).area+=area
    }
    for(const [i,b] of bins.entries()){
      const rows=[...b.values()],area=total(rows.map(r=>r.area))
      if(!area && field.capacity[i])rows.push({reach:sites.map(()=>0),area:0})
      for(const r of rows){
        const fraction=scale*(area?r.area/area:1)
        groups[i].push({...r,side,capacity:field.capacity[i]*fraction,stock:field.stock[i]*fraction})
      }
    }
  }
  const grounds=new Valley(sites,groups)
  grounds.area=fit.area+2*strip
  return grounds
}

export function installValley(w){
  const v=w.weekly,land=v.landscape,field=v.field.field
  if(v.basin || !v.trial.loss || v.trial.local || field.picked || field.grown || field.loss)
    throw Error('Expected initial seasonal plant inventory')
  const grounds=v.catchment.grounds=valleyGrounds(w)
  const scale=grounds.area/v.catchment.area
  field.stock=field.stock.map(n=>n*scale)
  field.capacity=field.capacity.map(n=>n*scale)
  field.initial=total(field.stock)
  land.opening[0]=0
  // Only game and fish belong to an individual cell. Vegetation remains
  // in the fixed atlas, including vacant areas before and after scouting.
  const init=c=>{c.capacity[0]=c.wild[0]=0}
  for(const c of w.camps)if(c.outside)init(c)
  v.trial.closeCells=null
  v.basin={init,shared:true,open(){},close(){},
    survey(c){
      const j=grounds.site(c)
      let capacity=0,available=0
      for(const group of grounds.groups)for(const r of group)if(r.reach[j]){
        capacity+=r.capacity
        available+=r.stock*(r.reach[j]===2?1:grounds.edge)
      }
      return capacity?Math.min(1,2*available/capacity):0
    },
    settle(r){
      if(r.plants>r.request+1e-7)throw Error('Bank exceeded plant work')
      land.unmet[0]+=Math.max(0,r.request-r.plants)
      r.c.remaining-=r.plants
      addBankFlow(v.corridor,0,r.plants)
    },
    census(){
      const {joint,distant,walking,effort,unspent}=grounds.stats
      const balance=effort-unspent-walking-field.picked
      if(!(Math.abs(balance)<.001))throw Error('Valley effort does not balance '+balance)
      return {joint,distant,walking,effort,unspent,area:grounds.area,standing:total(field.stock),
        opening:field.initial,shortage:field.limited,workBalance:balance}
    }}
}

// Realized food support at the observed work effort and population mix.
// Annual and seasonal figures exclude opening stores, gifts and reserves.
// They are diagnostics, never a ceiling on births or a promise of survival.
export function observeSupport(w){
  const before=w.onWeek
  const seasons=Array.from({length:4},()=>({days:0,need:0,net:0,gap:0}))
  w.onWeek=r=>{
    before?.(r)
    const s=seasons[w.quarter%4]
    s.days+=r.band.length*r.span
    s.need+=r.need*r.span
    s.net+=r.production+r.fish-r.spoiled
    s.gap+=Math.max(0,-r.balance)
  }
  return ()=>{
    const sum=k=>total(seasons.map(s=>s[k]))
    const need=sum('need'),net=sum('net'),days=sum('days'),gap=sum('gap')
    const cover=seasons.map(s=>s.need?s.net/s.need:null)
    const observed=cover.filter(n=>n!==null)
    for(const s of seasons)s.days=s.need=s.net=s.gap=0
    return {need,net,exposure:days,gap,cover,lean:observed.length?Math.min(...observed):null,
      support:need?days/365*net/need:null}
  }
}
