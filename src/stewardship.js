import { rootLife } from './riverFood.js'
// Arm P only. See docs/stewardship for evidence and unmeasured assumptions.
import { DAY, season } from './species.js'

export const stewardship=()=>({stats:{
  smokeKcal:0, coldCacheDays:0, groupTrips:0, extraPacked:0,
  patchBreaks:0, reachBreaks:0, pressureDays:0, pressureFoundings:0,
  pantryDraw:0, troutKcal:0
}})

// One removed adult, two legacy cargo units. Reference mass in g,
// wild fillet yield and protein/lipid percentages of fresh tissue.
export const troutEnergy=Math.round(187.5*.6785*(4*17.36+9*2.71)/100)
export const fishRatio=troutEnergy/3100

// Only visible sites can start a rest. Old reports cannot reset the clock.
// A hungry person, a hungry camp or work already in progress takes priority.
export function restSite(w,p,c,site,visible,river=false){
  if(p.hunger>=55 || c.food<2*c.size || c.outlook?.warning ||
     p.gatherTrip?.uid===site.uid || (river && p.action==='fish'))return false
  const key=river?'restPools':'restPatches'
  const list=p[key]
  if(list?.some(r=>r.id===site.uid && r.until>w.time))return true
  if(!visible || !(site.capacity>0) || site.available>.2*site.capacity)return false
  const recent=(list??[]).filter(r=>r.until>w.time).slice(-7)
  recent.push({id:site.uid,until:w.time+(river?30:14)*DAY})
  p[key]=recent
  w.steward.stats[river?'reachBreaks':'patchBreaks']++
  return true
}

export function storeTarget(w,c){
  if(w.winterDiet && !w.fixedAutumn && season(w)===2 && c.outlook?.winterTarget!=null)
    return c.outlook.winterTarget
  return (season(w)===2?30:10)+Math.ceil(c.outlook?.gap??0)
}

// Smoked fractions are mixed in each cache. Proportional withdrawals do
// not change a fraction. Use the mixed hazard until the next deposit.
export function smokeBatch(w,c,a,food,keeper){
  const fresh=[food[1]-food[6],food[2]-food[8]]
  const smoke=c.wood>=2 && keeper.energy>=15 && fresh[0]+fresh[1]>=600
  if(smoke){
    c.wood--
    keeper.energy-=5
  }
  for(const [i,tag,key] of [[1,6,'smokedMeat'],[2,8,'smokedFish']]){
    if(!food[i])continue
    const n=smoke?Math.floor(fresh[i-1]*.9):0
    a[key]=((a.stock[tag]??0)*(a[key]??0)+n)/((a.stock[tag]??0)+food[tag]+Math.floor(fresh[i-1]*.9))
    if(!Number.isFinite(a[key]))a[key]=0
    w.steward.stats.smokeKcal+=n
  }
}

// Effective cache temperatures for a temperate island, not measured weather.
// Replace the old winter multiplier for plant stores. Animal products
// retain their separate smoke and frost model.
export function storageLives(w,a,cold,observe=true){
  const days=[3,2,1,45,180,210,60,45,35]
  if(w.trophic?.cache){
    const s=season(w)
    const temp=cold?0:[10,18,10,3][s]
    const existing=s===3?.4:1
    const scale=existing*2**((18-temp)/10)
    for(const tag of [3,4,5,7])days[tag]*=scale
    if(a.linedUntil>w.time && a.stock[3]){
      if(observe)w.riverFood.stats.pitDays++
      const covered=Math.min(1,36000/a.stock[3])
      days[3]/=1-covered+covered*45/(w.weather?70:100)
    }
  }else if(w.riverFood)days[3]=rootLife(w,a)
  if(observe && cold && (a.stock[6] || a.stock[8]))w.steward.stats.coldCacheDays++
  for(const [tag,key,smoked] of [[6,'smokedMeat',120],[8,'smokedFish',90]]){
    if(!a.stock[tag])continue
    const share=a[key]??0
    const factor=cold?4:1
    days[tag]=factor/((1-share)/days[tag]+share/smoked)
  }
  return days
}
