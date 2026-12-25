// Observer only. No calls to the simulation RNG and no data in checkpoints.
// Each death closes 30 consecutive 24-hour windows at the fatal hour,
// truncated at birth or the start of observation. Environment sampled daily.
import {dist,returnSteps} from '../src/island.js'
import {totalKcal} from '../src/nutrition.js'
import {onSiteDays} from '../src/foodOutlook.js'
import {season} from '../src/species.js'
import {huntable} from '../src/annual.js'
import {peers} from './range-peers.mjs'

const span=720
const intakes=['pantry','trail','field','milk','nursing','surplus']
function journal(t){
  return {start:t,actions:Array(span),cost:new Uint16Array(span),
    meals:[],snapshots:[]}
}
function record(w,p,c,alive,context,detail){
  const key=c.id
  let site=context.get(key)
  if(!site){
    let game=0,plants=0,fish=0,meat=0
    const radius=3/w.region.km
    for(const g of w.groves)if(g.available>0 && dist(g,c)<=radius)plants++
    for(const a of w.animals)if(dist(a,c)<=radius && huntable(w,a))game++
    for(const f of w.fish)if(f.available>0 && dist(f,c)<=radius)fish++
    for(const k of w.carcasses)if(k.available && dist(k,c)<=radius)meat+=k.available
    let nearest=null,days=0,donor=null
    for(const q of w.tribes)if(q!==c && q.size){
      const cover=onSiteDays(w,q),km=dist(q,c)*w.region.km
      if(cover>2 && (nearest==null || km<nearest)){
        nearest=km;donor=q.id;days=cover
      }
    }
    site={camp:key,pantryKcal:totalKcal(c.diet.stock),days:+onSiteDays(w,c).toFixed(3),
      donor,donorKm:nearest==null?null:+nearest.toFixed(2),donorDays:+days.toFixed(2),
      game,plants,fish,meat,relocating:!!c.relocation,
      couriers:alive.filter(q=>q.tribe===key && !q.died && q.errand).length}
    if(detail){
      // A walkable path is only an opportunity. Do not equate it with a meal.
      let nearestPlant=Infinity,nearestGame=Infinity,nearestFish=Infinity
      for(const g of w.groves)if(g.available>0)nearestPlant=Math.min(nearestPlant,returnSteps(g,c))
      for(const a of w.animals)if(huntable(w,a))nearestGame=Math.min(nearestGame,returnSteps(a,c))
      for(const f of w.fish)if(f.available>0)nearestFish=Math.min(nearestFish,returnSteps(f,c))
      const km=n=>Number.isFinite(n)?+(n*w.region.km).toFixed(2):null
      const work={}
      for(const q of alive)if(q.tribe===key && !q.died)work[q.action]=(work[q.action]??0)+1
      Object.assign(site,{plantKm:km(nearestPlant),gameKm:km(nearestGame),fishKm:km(nearestFish),work})
    }
    context.set(key,site)
  }
  const family=[]
  for(const q of alive)if(q!==p && !q.died &&
      (p.parents?.includes(q.id)||q.parents?.includes(p.id)||q.id===p.guardian||p.id===q.guardian))
    family.push([q.id,q.action,Math.round(dist(q,p)*w.region.km*10)/10,Math.round(q.hunger)])
  return {at:w.time,...site,km:+(dist(p,c)*w.region.km).toFixed(2),hp:+p.hp.toFixed(1),
    hunger:+p.hunger.toFixed(2),reserve:p.reserve||0,ill:!!p.ill,wound:p.wound>w.time,
    carrying:p.cargo,travel:!!(p.trek||p.errand||p.expedition),family}
}
export function attachAudit(w,arm,seed,emit,detail=false){
  const book=[],start=w.time
  let residents, terminal, losses=0, targets=0,huntHours=0
  w.onQuarry=()=>targets++
  w.onIntake=(p,kcal,type)=>{
    if(kcal>0)book[p.id].meals.push([w.time,type,kcal])
  }
  w.onRoster=alive=>{
    residents=alive
    for(const c of w.tribes)c.onMeal=w.onIntake
    for(const p of alive)book[p.id]??=journal(w.time)
  }
  w.onCost=(p,kcal)=>{
    const j=book[p.id],i=w.time%span
    j.cost[i]=kcal
    j.actions[i]=p.action
    if(p.action==='hunt')huntHours++
  }
  w.onResidents=alive=>{
    if(w.time%24)return
    const context=new Map()
    for(const p of alive)if(!p.died){
      const j=book[p.id]
      j.snapshots.push(record(w,p,w.tribes[p.tribe],alive,context,detail))
      if(j.snapshots.length>30)j.snapshots.shift()
      while(j.meals.length && j.meals[0][0]<=w.time-span)j.meals.shift()
    }
  }
  w.onFatalHour=(p,c)=>{
    terminal=record(w,p,c,residents,new Map(),detail)
    if(detail)Object.assign(terminal,{provisions:p.provisions?totalKcal(p.provisions):0,
      name:p.name,action:p.action,stamina:p.stamina})
  }
  w.onLoss=(p,c)=>{
    const j=book[p.id]
    book[p.id]=null
    if(p.reason!=='Hunger')return
    const days=[]
    for(let to=w.time;to>=j.start && to>w.time-span;to-=24){
      const from=Math.max(j.start,to-23)
      const day={from,to,cost:0,actions:{},...Object.fromEntries(intakes.map(s=>[s,0]))}
      for(let t=from;t<=to;t++){
        const i=t%span,act=j.actions[i]
        day.actions[act]=(day.actions[act]||0)+1
        day.cost+=j.cost[i]
      }
      for(const [t,type,kcal] of j.meals)if(t>=from && t<=to)day[type]+=kcal
      day.state=to===w.time?terminal:j.snapshots.find(s=>s.at>=from && s.at<=to)
      days.unshift(day)
    }
    losses++
    emit({...peers(w,p,c,arm,seed),elapsed:w.time-start,season:season(w),at:w.time,
      born:p.born,parents:p.parents,guardian:p.guardian??null,days})
  }
  return ()=>{
    const {created,human,wolf,fox,spoiled}=w.packs.meat.human
    const {pursuits,cuttingHours,deliveredKg,transitLoss,stranded,spillKcal}=w.fieldwork
    return {losses,targets,huntHours,pursuits,cuttingHours,created,human,wolf,fox,spoiled,
      collected:Object.values(w.packs.meat).reduce((n,r)=>n+r.human,0),
      deliveredKg,transitLoss,stranded,spillKcal,...w.winter?.stats}
  }
}
