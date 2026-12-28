// Route memory contains only coordinates and a person's
// own realised returns. The decision engine still selects every action.
import {clearPath,clamp,dist,land,staminaPace} from './island.js'
import {DAY,season,yearHours} from './species.js'
import {onSiteDays} from './foodOutlook.js'
import {walkKm} from './riverAccess.js'
import {activePace} from './walking.js'
import {planBasket} from './gathering.js'
import {attempts,spearAccuracy,troutPortion} from './riverFood.js'
import {totalKcal} from './nutrition.js'

// Apply once at creation. Replays predating this switch keep their rules.
export function provisionFromStart(w){
  if(w.time!==8 || !w.campNetwork || !w.metricWalking || !w.range?.needFirst || w.logisticsStudy)
    throw Error('Expected a new regional world')
  w.reliefStudy={calls:0,reviews:0,gatherHours:0}
  w.routeStudy={}
  w.logisticsStudy={dayOne:true,sharing:true,carry:true,separated:0,carriedHours:0}
  return w
}

const work=['forage','fish','butcher','hunt']
const food=['fruit','fish','meat']
const seasonKey=(w,p)=>p.routes?.filter(r=>r.season===season(w) && w.time-r.at<2*yearHours(w))??[]
const count=(s,k,n=1)=>s[k]=(s[k]??0)+n

export function netRate(w,p,c,site,kcal,workHours){
  const out=dist(p,site)*w.region.km, back=walkKm(w,site,c)
  if(!Number.isFinite(back))return -Infinity
  const speed=w.logisticsStudy?activePace(w,p)*w.region.km:(p.body?.pace??2.6)*w.region.km*staminaPace(p)
  const hours=workHours+out/speed+back/(speed*(p.body?.loaded??.86))
  const walking=(out+1.32*back)*.5*(p.body?.mass??60)*(w.weather?1.1:1)
  const hourly=(p.body?.demand??1)*2050/DAY
  return (kcal-walking)/hours-hourly
}

function destination(w,p,c,range,visible){
  let best,score=0
  for(const r of seasonKey(w,p)){
    const km=walkKm(w,r,c)
    if(km>range || dist(p,r)<visible || r.retry>w.time || r.net<=0)continue
    const value=r.net/(1+km)*(1-(w.time-r.at)/(2*yearHours(w)))
    if(value>score){best=r;score=value}
  }
  if(best)return {x:best.x,z:best.z,learned:true}
  // A short circuit or an occasional wider sweep. Terrain is known,
  // remote stock isn't. Stagger bearings between people and days.
  const day=Math.floor(w.time/DAY)
  for(let i=0;i<10;i++){
    const a=2.39996323*(p.id+day+3*i)
    const radius=range*((day+p.id)%3===0?1:.62)/w.region.km
    const t={x:c.x+radius*Math.cos(a),z:c.z+radius*Math.sin(a)}
    if(land(t.x,t.z) && dist(p,t)>1 && clearPath(p,t) && walkKm(w,t,c)<=range*1.25)return t
  }
}

// Replace undirected curiosity only when the camp is short of food.
export function routeChoices(w,p,c,options,visible){
  if(p.expedition || p.trek || p.returning || p.passage || p.errand || p.raiding || p.ill)return
  const idle=options.find(o=>o[0]==='explore' && o[2]==='Curiosity')
  if(!idle)return
  if(p.load){
    if(food.includes(p.cargo))idle[1]=0
    return
  }
  const short=onSiteDays(w,c)<2
  for(const o of options){
    const t=o[3]
    if(!['forage','fish'].includes(o[0]) || !t || t.seen || t.marine ||
       dist(p,t)>visible || !clearPath(p,t))continue
    const plan=o[0]==='forage'?planBasket(w,p,c,t):{
      units:Math.min(t.available,attempts(w,t,'spear')*spearAccuracy(w,p)),
      kcal:troutPortion(w,t).kcal,hours:1}
    if(!plan)continue
    const rate=netRate(w,p,c,t,plan.units*plan.kcal,plan.hours)
    o[1]*=1+clamp(rate/2200,-.35,.35)
  }
  if(!short)return
  const hour=w.time%DAY
  const away=dist(p,c)*w.region.km>.5
  const rest=p.energy<25 || p.stamina<25 || p.thirst>=70 || p.wound>w.time || p.hunger>85 && c.food>0
  if(hour>=17 || rest || p.sweep?.done===Math.floor(w.time/DAY)){
    idle.splice(0,4,'return',away ? .75 : .08,away?'End food search':'Stay near camp',c)
    return
  }
  if(options.some(o=>work.includes(o[0]) && o[1]>.6)){
    idle[1]=0
    return
  }
  const today=Math.floor(w.time/DAY)
  let t=p.sweep
  if(t && (t.day!==today || t.camp!==p.tribe))t=p.sweep=null
  if(!t && !away){
    const range=Math.min(p.lactatingUntil>w.time?1.5:4.5,(19-hour)*.7)
    const goal=destination(w,p,c,range,visible)
    if(goal)t=p.sweep={...goal,camp:p.tribe,day:today,until:w.time+5}
  }
  if(!t || w.time>=t.until || dist(p,t)<1){
    if(t)t.done=today
    idle.splice(0,4,'return',away ? .85 : .1,away?'End food search':'Stay near camp',c)
    return
  }
  idle.splice(1,3,.72,t.learned?'Revisit seasonal food site':'Search for food',t)
}

export function startRoute(w,p,target){
  const seeking=p.action==='explore' && (target===p.sweep || target?.bank)
  if(!seeking && !work.includes(p.action))return
  const trip=p.outing??={camp:p.tribe,start:w.time,spent:0,km:0}
  if(seeking && target.learned && !trip.learned){
    trip.learned=true
    count(w.routeStudy,'recalls')
  }
  if(!p.load && target && Number.isFinite(target.x) && Number.isFinite(target.z))
    trip.goal={x:target.x,z:target.z}
}

export function markDelivery(p,c,before){
  if(p.outing && before!=null)p.outing.kept=totalKcal(c.diet.delivered)-before
}

// spend() charges the PREVIOUS leg. Close after the loaded leg has been
// charged, even when unloading and sharing happened in the same tick.
export function costRoute(w,p,distance){
  const t=p.outing
  if(!t)return
  t.spent+=p.lastKcal
  t.km+=distance*w.region.km
  const hours=w.time-t.start
  const home=dist(p,w.tribes[p.tribe])*w.region.km<=.5
  if(t.kept==null && t.camp===p.tribe && hours<DAY && !(home && !p.load &&
    ['return','sleep','eat'].includes(p.action)))return
  const kept=t.kept??0
  const s=w.routeStudy
  count(s,'trips')
  count(s,'hours',hours)
  count(s,'km',t.km)
  count(s,'spent',t.spent)
  count(s,'kept',kept)
  if(!kept)count(s,'empty')
  if(t.learned && kept)count(s,'recallDelivered')
  if(t.goal && t.camp===p.tribe && hours>0){
    const list=p.routes??=[]
    const old=list.find(r=>r.season===season(w) && dist(r,t.goal)*w.region.km<.4)
    if(old)list.splice(list.indexOf(old),1)
    if(old || kept){
      const rate=(kept-t.spent)/hours
      list.unshift({...t.goal,season:season(w),at:w.time,net:old ? .5*(old.net+rate) : rate,
        retry:w.time+(kept?2:7)*DAY})
      if(list.length>24)list.pop()
    }
  }
  delete p.outing
  if(p.sweep)p.sweep.done=Math.floor(w.time/DAY)
}

// Only price a new discretionary outing. The hourly ledger charges distance
// on the next tick, so midnight still belongs to the preceding walking day.
export function recordActivity(w,p,distance){
  const day=Math.floor((w.time-1)/DAY)
  if(p.walkDay!==day){p.walkDay=day;p.walkedKm=0}
  p.walkedKm+=distance*w.region.km
}

export function weighOuting(w,p,c,options){
  if(p.load || p.expedition || p.trek || p.passage || p.returning || p.errand ||
     p.raiding || p.drive?.until>w.time || p.pursuit || p.thirst>=70 || p.hunger>=70 ||
     dist(p,c)*w.region.km>.15 || p.walkDay!==Math.floor(w.time/DAY))return
  const days=onSiteDays(w,c)
  if(days<2)return
  const allowance=(8+4*p.genes.endurance)*(.75+.25*clamp(p.stamina/75))
  let pressure=0
  for(const option of options){
    const [goal,,,site]=option
    if(!['explore','forage','hunt','fish','wood'].includes(goal) ||
       !Number.isFinite(site?.x) || !Number.isFinite(site.z))continue
    const trip=(dist(p,site)+dist(c,site))*w.region.km
    const effort=clamp((p.walkedKm+trip-allowance)/5)*clamp((days-2)/2)
    option[1]*=1-.85*effort
    pressure=Math.max(pressure,effort)
  }
  // Existing local and care actions still compete through Prometheus.
  if(pressure>0)options.push(['return',pressure*.72,'Rest near the hearth',c])
}
