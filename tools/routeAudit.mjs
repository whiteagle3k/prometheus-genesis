// Non-mutating measurement hooks. Keep individual histories out of public exports.
import {readFileSync,writeFileSync} from 'node:fs'
import {dist} from '../src/island.js'
import {totalKcal} from '../src/nutrition.js'

function add(row,key,n=1){row[key]=(row[key]??0)+n}
function merge(out,row){for(const k in row)add(out,k,row[k])}
const age=(w,p)=>(w.time-p.born)/8760
const band=y=>y<.5?'0-5':y<1?'6-11':y<2?'12-23':'24-35'
export function routeAudit(w,file,previous){
  const stats=previous?JSON.parse(readFileSync(previous+'.observations')):{adult:{},infant:{},losses:[],ring:{}}
  // Aggregate a separate ledger for the paired continuation only.
  const ledger=previous?(stats.supply={year:{},spring:{}}):null
  const opening=w.time
  const charge=(key,n=1)=>{
    if(!ledger)return
    add(ledger.year,key,n)
    if(w.time<=opening+92*24)add(ledger.spring,key,n)
  }
  // The field trial records retained plant kcal by kind, including the first year.
  const crops=process.env.EVOSIM_FIELD_DIET==='1'?Array(15).fill(0):null
  const delivery=(p,i,n)=>{
    if(n<=0)return
    if(crops && i===0)crops[p.plant]+=n
    charge('deliveries')
    charge(['plants','meat','fish'][i],n)
    if(p.outing){
      charge('timed')
      charge('travelHours',w.time-p.outing.start)
    }
  }
  const {ring}=stats
  const now=new Map()
  function record(p){
    if(!now.has(p.id))now.set(p.id,{})
    return now.get(p.id)
  }
  w.onCost=(p,kcal,i,distance)=>{
    const row=record(p)
    if(ledger && age(w,p)>=18){
      charge(p.sex?'womenHours':'menHours')
      charge(p.sex?'womenKm':'menKm',distance*w.region.km)
      charge('adultHours')
      charge('km',distance*w.region.km)
      if(p.action==='forage')charge('forageHours')
    }
    add(row,'spent',kcal)
    add(row,'km',distance*w.region.km)
  }
  const intake=(p,n,k)=>{
    add(record(p),k,n)
    if(ledger && k==='pantry'){
      charge('pantry',n)
      if(age(w,p)<18)charge('children',n)
      if(!p.reserve)charge('depleted',n)
      if(dist(p,w.tribes[p.tribe])*w.region.km>.15)charge('remote',n)
    }
  }
  w.onIntake=intake
  w.onMilkOffer=(p,m,need,amount,reason)=>{
    if(amount && m.id!==p.parents[0])add(record(p),'otherMilk',amount)
    if(!amount && need>0)add(record(p),reason)
  }
  w.onNursingSearch=(p,n)=>add(record(p),n?'helper':'noHelper')
  function child(p,c,row){
    add(row,'hours')
    const m=w.people[p.parents[0]]
    add(row,!m?'unknown':m.died?'deadMother':dist(m,p)>5?'apart':'near')
    if(!totalKcal(c.diet.stock))add(row,'empty')
    if(p.ill)add(row,'ill')
    if(p.hunger>95)add(row,'severe')
    const b=band(age(w,p))
    merge(stats.infant[b]??={},row)
    const a=ring[p.id]??=[]
    if(a.length>=720)a.shift()
    a.push(row)
    return b
  }
  return {
    crops,
    before(){
      for(const c of w.tribes){
        c.onMeal=intake
        if(ledger || crops)c.diet.onReturn=delivery
      }
    },
    capture(p,c){
      if(age(w,p)>=3)return
      const b=child(p,c,record(p))
      const totals={}
      for(const row of ring[p.id])merge(totals,row)
      stats.losses.push({band:b,hour:w.time-8,stock:totalKcal(c.diet.stock),...totals})
    },
    after(){
      for(const p of w.people){
        const y=age(w,p)
        if(p.died||y>=3)delete ring[p.id]
        if(p.died)continue
        const c=w.tribes[p.tribe]
        if(y<3)child(p,c,record(p))
        if(y<18)continue
        const key=p.action==='explore'?'explore/'+p.reason:p.action
        const row=stats.adult[key]??={}
        merge(row,record(p))
        add(row,'hours')
        if(!totalKcal(c.diet.stock))add(row,'empty')
        if(p.hunger>80)add(row,'hungry')
        if(p.load>0)add(row,'loaded')
      }
      now.clear()
    },
    finish(){writeFileSync(file+'.observations',JSON.stringify(stats))}
  }
}
