import {renewHabitat} from './settlement.mjs'
import {quarterWeather} from './rangeStudy.mjs'
import {appetite} from './fieldDiet.mjs'
import {weeklyQuarter} from './weekly.mjs'
// Experimental demographic projection. It uses the detailed model's founders,
// heredity and human utility policy. The seasonal hazards below are hypotheses,
// not measured Palaeolithic rates. No hourly event history can be inferred.
import {seasonalNetwork,seasonalCouncil,distribute} from './seasonalCamps.mjs'
import {campHabitat,rationQuarter} from './seasonalAccess.mjs'
import {riverQuarter,restoreRiver} from './seasonalRiver.mjs'
import {activate,clamp,rand} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {heredity} from '../src/traits.js'
import {inheritLoad,burden} from '../src/recessive.js'
import {beginAgents,prepareAgents} from '../src/entities.js'
import {gzipSync,gunzipSync} from 'node:zlib'

const year=8760
const age=(w,p)=>(w.time-p.born)/year
const line=p=>[p.id,p.born,p.parents,p.tribe]
export const related=(a,b)=>a.parents.includes(b.id)||b.parents.includes(a.id)||
  a.parents.some(id=>b.parents.includes(id))

export function simplify(world,rivers=world.riverRecovery,local=!!world.riverAccess){
  const {origin,seed,time,agency,genetics,people,setup}=world
  const network=local && !!world.campNetwork
  const stocks=Array(10).fill(0)
  for(const a of world.animals)if(!a.dead)stocks[a.kind]++
  const camps=world.tribes.map(({x,z})=>({x,z,store:0}))
  if(local)for(const [i,c] of camps.entries())Object.assign(c,campHabitat(world,world.tribes[i]))
  for(const p of people){
    const c=camps[p.tribe]
    p.x=c.x
    p.z=c.z
    p.skill=age(world,p)>=16?.5:0
  }
  return {origin,seed,time,agency,genetics,people,setup,camps,region:{km:world.region?.km},
    ...(local?{localFood:true}:{}),
    ...(network?{social:seasonalNetwork(world,camps)}:{}),
    ...(world.riverAccess?{riverAccess:world.riverAccess}:{}),
    lineage:people.map(line),animals:[],fish:rivers?world.fish:[],
    ...(rivers?{riverRecovery:!!world.riverRecovery,yearDays:365,
      river:{portions:!!world.foodAccess,bank:0,grams:0,kcal:0,catch:[0,0]}}:{}),stocks,baseline:[...stocks],
    quarter:0,counts:{births:0,deaths:0,hungerDeaths:0,outbreaks:0,clashes:0,
      shortageSeasons:0,relocations:0,mutations:0}}
}

function census(w){
  return [{population:w.people.length,camps:new Set(w.people.map(p=>p.tribe)).size,
    generation:Math.max(0,...w.people.map(p=>p.generation)),wolves:w.stocks[7],
    species:w.stocks.filter(n=>n>0).length,
    ...w.counts}]
}

export function newborn(w,m,f){
  const id=w.lineage.length,traits=heredity(w,m,f)
  const p={id,name:'P'+id,born:w.time,sex:Number(rand(w)<.5),tribe:m.tribe,
    x:m.x,z:m.z,parents:[m.id,f.id],ancestry:(m.ancestry+f.ancestry)/2,
    denisovan:((m.denisovan??0)+(f.denisovan??0))/2,
    generation:Math.max(m.generation,f.generation)+1,...traits,
    loadVariants:inheritLoad(w.origin,id,[m,f]),skill:0,energy:100,hunger:0,thirst:0,hp:100}
  w.lineage.push(line(p))
  w.counts.births++
  w.counts.mutations+=(p.mutations?.length??0)+p.loadVariants.novel
  m.nextBirth=w.quarter+12
  w.people.push(p)
}

// One unit of food supports one adult for a quarter. Stored surplus decays.
// Hunting subtracts animals from finite stocks. Local extinction is absorbing.
function food(w,config){
  const cold=config.zone==='subarctic'
  const season=config.zone==='tropics'?1:(cold?[.83,1.18,1.04,.55]:[1,1.2,1.12,.68])[w.quarter%4]
  const supply={scarce:.71,normal:1,rich:1.35}[config.supply]
  const [shock,weather]=quarterWeather(w)
  // A seven-day interruption is not a quarter-long total supply shock.
  const observed=config.zone==='temperate'?[1,1.35,1.31,.87][w.quarter%4]:season
  const yieldFactor=w.localFood?observed*(1-(1-shock)*7/91)*(.9+.2*weather):
    season*shock*(.85+.3*weather)
  if(w.weekly?.landscape && w.weekly.corridor)renewHabitat(w,yieldFactor/observed,supply)
  const prey=w.stocks[0]+w.stocks[1]
  const wolves=w.stocks[7]
  for(let k=0;k<w.stocks.length;k++){
    const n=w.stocks[k]
    if(!n)continue
    const cap=w.baseline[k]*supply*(k===7?Math.min(1,prey/250):1)
    const growth=.15*(1-n/Math.max(1,cap))+.22*(yieldFactor-1)
    const kills=k<2 && prey?wolves*1.6*n/prey:0
    w.stocks[k]=Math.max(0,Math.floor(n*(1+growth)-kills+(rand(w)-.5)*Math.sqrt(n)+rand(w)))
  }
  const trips=w.river && !w.weekly?riverQuarter(w):null
  let shortage=false
  const rows=[]
  for(const [i,c] of w.camps.entries()){
    const band=w.people.filter(p=>p.tribe===i)
    if(!band.length){if(c.lots)c.lots.fill(0);c.store=0;if(w.localFood)c.dried=0;continue}
    let work=0,need=0
    for(const p of band){
      const years=age(w,p),goal=p.agent.goal
      need+=years<4?.45:years<13?.72:1
      p.skill=clamp(p.skill+(goal==='learn'?.04:.008))
      p.agent.experience=Math.min(100,p.agent.experience+1)
      if(years>=10)work+=(years<16||years>=55?.58:1)*(goal==='provision'?1.12:goal==='recover'?.55:.93)*
        (.8+.22*p.skill+.13*p.genes.endurance)*(w.weekly?.childLoad?1:1-burden(p))
    }
    if(trips)work=Math.max(0,work-trips[i].work)
    if(w.social && !w.weekly){
      work=Math.max(0,work-c.cost/[92,92,91,90][w.quarter%4])
      c.cost=0
    }
    const established=w.localFood && w.quarter>=4
    const gathered=Math.min((established?20:15)*supply,work*(established?1.7:1.4)*Math.sqrt(supply))*yieldFactor
    const k=rand(w)<.5?0:1
    const field=w.weekly?.field?.arm==='B' && !c.outside
    const adults=field?band.filter(p=>age(w,p)>=18 && p.energy>20):[]
    const hunger=adults.length?adults.reduce((s,p)=>s+appetite(p),0)/adults.length:0
    // Additional hunts require adult labour, including unsuccessful searches.
    const extra=Math.min(work,adults.length)*hunger
    if(field)c.cost+=extra
    const harvest=c.outside?0:Math.min(w.stocks[k],Math.floor(rand(w)+.55*(work+extra)*Math.min(1,w.stocks[k]/150)))
    w.stocks[k]-=harvest
    if(w.localFood){
      const days=[92,92,91,90][w.quarter%4]
      const potential=c.potential*supply*yieldFactor
      const land=Math.min(Math.max(0,potential-harvest*.55),gathered)+harvest*.55
      const demand=need*(established?1.17:w.demandScale??1.28)
      if(w.weekly){
        const measured=w.weekly.calibration?.perKill
        const game=harvest*(measured==null ? .55 : measured/(2400*days))
        // A smaller load returned from a kill need not release additional
        // edible plant production. J retains the pre-correction plant budget.
        const occupied=w.weekly.calibration?.separate?harvest*.55:game
        rows.push({i,c,days,potential,game,occupied,yieldFactor,supply,weatherFactor:yieldFactor/observed})
      }
      else if(w.social)rows.push({i,c,band,days,need:demand,land,fish:trips[i].food})
      else if(rationQuarter(w,c,band,days,demand,land,trips[i].food))shortage=true
      continue
    }
    const available=gathered+harvest*.55+c.store*.7+(trips?.[i].food??0)
    c.store=clamp(available-need,0,need*.65)
    const deficit=clamp(1-available/need)
    if(deficit>.25)shortage=true
    for(const p of band){
      p.hunger=clamp(p.hunger*.35+deficit*80,0,100)
      p.energy=100-p.hunger*.75
      p.stamina=p.energy
    }
  }
  if(w.weekly)return rows
  if(w.social){
    distribute(w,rows)
    for(const {c,band,days,need,land,fish} of rows)
      if(rationQuarter(w,c,band,days,need,land,fish))shortage=true
  }
  if(shortage)w.counts.shortageSeasons++
}

export async function project(w,config,backend){
  if(w.people.length){
    if(w.social)seasonalCouncil(w)
    if(backend)await prepareAgents(w,backend)
    beginAgents(w)
  }
  const rows=food(w,config)
  if(w.weekly){
    await weeklyQuarter(w,rows,backend,newborn)
    return census(w)
  }
  w.time+=year/4
  w.quarter++
  if(!w.people.length)return census(w)
  const epidemic=rand(w)<.015
  const conflict=new Set(w.people.map(p=>p.tribe)).size>1 && rand(w)<.012
  if(epidemic)w.counts.outbreaks++
  if(conflict)w.counts.clashes++
  w.people=w.people.filter(p=>{
    const years=age(w,p)
    const hazard=years<1?.04:years<5?.008:.0025+.004*Math.exp((years-50)/8)
    const hunger=w.localFood?p.hungerRisk:.36*Math.pow(p.hunger/100,4)
    const roll=rand(w)
    if(roll>=hunger+hazard*(1+burden(p))+(epidemic?.14*(1-p.genes.immune):0)+(conflict&&years>=16?.06:0))return true
    if(roll<hunger){w.counts.hungerDeaths++;w.onSeasonLoss?.(p)}
    w.counts.deaths++
    w.lineage[p.id][4]=w.time
    return false
  })
  const males=w.people.filter(p=>!p.sex && age(w,p)>=18 && age(w,p)<55)
  for(const m of w.people.slice()){
    if(!m.sex||age(w,m)<18||age(w,m)>=40||m.nextBirth>w.quarter||
       rand(w)>=.08*(1-m.hunger/100))continue
    const eligible=males.filter(f=>!related(m,f))
    const local=eligible.filter(f=>f.tribe===m.tribe)
    const pool=local.length&&rand(w)<.8?local:eligible
    if(!pool.length)continue
    const f=pool[Math.floor(rand(w)*pool.length)]
    if(f.tribe!==m.tribe){
      const mover=rand(w)<.5?m:f
      mover.tribe=mover===m?f.tribe:m.tribe
      const {x,z}=w.camps[mover.tribe]
      Object.assign(mover,{x,z})
      w.counts.relocations++
    }
    newborn(w,m,f)
  }
  return census(w)
}

export async function projection(config,blob,backend,quarters,launch,open){
  const w=blob?JSON.parse(gunzipSync(blob)):simplify(launch(config))
  activate(layoutFor(w.setup))
  if(blob && w.river)restoreRiver(w)
  if(open && w.people.length)backend=open()
  const before=census(w),samples=[]
  for(let i=0;i<quarters;i++)samples.push(await project(w,config,backend))
  return {before,samples,after:samples.at(-1),blob:gzipSync(JSON.stringify(w),{level:1})}
}
