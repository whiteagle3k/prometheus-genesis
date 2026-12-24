// Residential groups, distinct from ancestry. None of the counters feed
// reproduction. Each home keeps its own observations, even after a split.
import { DAY, yearHours } from './species.js'
import { clamp, dist, clearPath, move } from './island.js'
import { mature, relatives, meet } from './networks.js'
import { historyEffect } from './exchange.js'
import { join } from './settlements.js'

export const bandState=()=>({version:1,stats:{
  appointments:0,successions:0,initiatives:0,proposals:0,prioritiesChanged:0,
  introductions:0,mutualMoves:0,crossBirths:0,assemblies:0,fusionAttempts:0,
  fusionReturns:0,fusions:0,fusionPeople:0,
}})

const adult=(w,p)=>!p.died && w.time-p.born>=18*yearHours(w)
export function leaderOf(w,c){
  const p=w.people[c.guide?.id]
  return p && adult(w,p) && p.tribe===c.id && !p.stay && p.hp>40 ? p : null
}

// Trust from others, accumulated skill, and recent work. A remembered
// contribution loses half of its influence in one quarter of a year.
function credit(w,p){
  return p.service ? p.service.total*2**(-4*(w.time-p.service.at)/yearHours(w)) : 0
}
export function served(w,p){
  if(p.service?.at===w.time)return
  p.service={at:w.time,total:credit(w,p)+1}
}
export function selectGuide(w,c,members,log){
  const voters=members.filter(p=>adult(w,p)&&!p.stay)
  const past=leaderOf(w,c)
  if(voters.length<2){delete c.guide;return}
  if(past && w.time-c.guide.reviewed<Math.round(yearHours(w)/12))return
  const rank=voters.filter(p=>p.hp>40).map(p=>{
    const trust=voters.reduce((n,q)=>q===p?n:n+clamp((q.bonds[p.id]||0)/30),0)/(voters.length-1)
    const skill=Object.values(p.skills).reduce((a,b)=>a+clamp(b),0)/Object.keys(p.skills).length
    const age=clamp((w.time-p.born)/yearHours(w)/45)
    const contribution=clamp(credit(w,p)/Math.max(4,yearHours(w)/DAY/8))
    return {p,score:.45*trust+.2*skill+.15*age+.2*contribution,trust,contribution}
  }).sort((a,b)=>b.score-a.score || a.p.id-b.p.id)
  if(!rank.length){delete c.guide;return}
  const current=rank.find(r=>r.p===past)
  const top=current && current.score+.08>=rank[0].score?current:rank[0]
  const since=top.p===past?c.guide.since:w.time
  c.guide={id:top.p.id,since,reviewed:w.time,trust:top.trust,service:top.contribution}
  if(top.p===past)return
  if(c.formerGuide!=null && top.p.id!==c.formerGuide)w.bands.stats.successions++
  c.formerGuide=top.p.id
  w.bands.stats.appointments++
  log(w,top.p,top.p.name+' · Chosen to lead the camp','council')
}

// The leader can sway close priorities only when participating. Survival
// checks and the subsequent action choice remain with each person.
export function propose(w,c,here,options){
  const p=leaderOf(w,c)
  if(!p || !here.includes(p) || p.ill || here.length<2)return
  const before=options[0][0]
  const goal=c.food<c.size*1.5 || here.some(q=>q.hunger>65) ? 'provision' :
    here.some(q=>q.ill || q.hp<60) || c.wood<2 ? 'shelter' :
    p.genes.curious>.55 ? 'discover' : 'provision'
  options.find(([name])=>name===goal)[1]+=.04+.08*c.guide.trust
  options.sort((a,b)=>b[1]-a[1])
  w.bands.stats.proposals++
  if(options[0][0]!==before)w.bands.stats.prioritiesChanged++
  c.guide.proposal=goal
}

export function localPairs(w,members){
  const adults=members.filter(p=>mature(w,p))
  let n=0
  for(const p of adults)if(p.sex)for(const q of adults)
    if(!q.sex && !relatives(w.people,p,q))n++
  return n
}

// A visit creates a chance to meet one person at a time. Neither the host
// nor the visitor learns where an absent person is, or who lives elsewhere.
export function introductions(w,alive,log){
  for(const p of alive){
    if(p.visit==null || !p.trek || p.raiding || p.load || p.action==='sleep' || !mature(w,p))continue
    const h=w.tribes[p.visit],home=w.tribes[p.tribe]
    if(!h?.size || h===home || h.relocation || home.relocation || dist(p,h)>5 ||
      hostile(w,h.id,home.id))continue
    const q=alive.filter(q=>q.tribe===h.id && mature(w,q) && !q.stay && !q.ill && !q.raiding &&
      q.action!=='sleep' && q.hp>60 && q.sex!==p.sex && dist(q,p)<4 && dist(q,h)<6 &&
      !relatives(w.people,p,q) && clearPath(p,q) && !(q.grudges?.[p.id]>0 || p.grudges?.[q.id]>0))
      .sort((a,b)=>(p.bonds[b.id]||0)-(p.bonds[a.id]||0) || dist(a,p)-dist(b,p))[0]
    if(!q)continue
    meet(w,p,q)
    w.bands.stats.introductions++
    join(w,p,q,log)
  }
}

export function hostile(w,a,b){
  return !!w.exchange && (historyEffect(w,a,b)<0 || historyEffect(w,b,a)<0)
}

export function reserveProvider(w,p,from){
  const adults=w.people.filter(q=>q.tribe===from.id && adult(w,q) && !q.stay)
  if(adults.length<2 && from.size>1)return true
  return w.people.some(q=>!q.died && q.tribe===from.id && w.time-q.born<12*yearHours(w) &&
    (q.guardian===p.id || (q.parents.includes(p.id) &&
      !adults.some(a=>a!==p && q.parents.includes(a.id)))))
}

// Gathering before a move is bounded. An errand, a load, care, water,
// food and rest take precedence. No one teleports to the assembly point.
export function rally(w,p,c){
  if(!c.assembly || p.load || p.ill || p.trek || p.errand || p.expedition || p.gatherTrip ||
    p.stay || p.raiding || p.returning || p.hunger>48 || p.thirst>45 || p.energy<32 ||
    p.bringChild>w.time || w.time%DAY<6 || w.time%DAY>=19)return false
  p.action='settle'
  p.reason='Gathering for a move'
  if(dist(p,c)>3)move(p,c,p.body?.pace??1.65)
  return true
}
