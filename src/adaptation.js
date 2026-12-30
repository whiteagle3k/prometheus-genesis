import { season, yearHours } from './species.js'
import { clamp } from './island.js'

export const adaptation = () => ({
  version:1, reviews:0, reversals:0, expired:0, advised:0,
  collected:0, spent:0, mixed:0, compoundUses:0, repairs:0, shortages:0,
  mentoring:0, apprentices:0, vertical:0, generational:0, forgotten:0,
  inferred:0, borrowed:0, crossTalk:0, crossUnderstood:0, orderChanges:0,
})

// A decision gets one review. Evidence is local to the person and season.
// A bad trip after a run of good ones gets more weight than another good one.
export function beginReview(w,p,choice) {
  if (p.review) return
  p.review={at:w.time,task:choice.pick,season:season(w),hp:p.hp,hunger:p.hunger,
    energy:p.energy,returns:0,source:choice.source}
}
export function review(w,p) {
  const r=p.review
  if(!r || w.time-r.at<24) return
  const score=clamp(r.returns + (p.hp-r.hp)/35 + (r.hunger-p.hunger)/120 +
    (p.energy-r.energy)/200 - 0.1,-1,1)
  const memory=p.results??={}
  const key=r.task+r.season
  const last=memory[key]?.value??0
  const rate=0.15+0.35*clamp(Math.abs(score-last))
  memory[key]={value:last+rate*(score-last),at:w.time}
  const a=w.adaptiveCulture
  a.reviews++
  if (r.source!=='local') a.advised++
  if(last*score<0) a.reversals++
  delete p.review
}
export function payoff(w,p,task) {
  const row=p.results?.[task+season(w)]
  return row ? 0.12*row.value*2**(-(w.time-row.at)/yearHours(w)) : 0
}

export function returned(w,c,p) {
  const item=p.cargo
  if(!p.load) return
  const r=p.review
  if(r && ((item==='fish'||item==='marine') && r.task==='fish' ||
     item==='fruit' && r.task==='forage' || item==='wood' && r.task==='wood' ||
     item==='meat' && r.task==='hunt')) r.returns+=0.6
  // By-products of finite trips. Stone flakes are collected from a finite
  // gravel deposit on water trips. A full store receives no additional unit.
  const stock=c.materials??={stone:0,bone:0,hide:0,fibre:0,resin:0}
  const take=k=>{
    if(stock[k]>=16)return false
    stock[k]++
    w.adaptiveCulture.collected++
    return true
  }
  if(item==='fruit') take('fibre')
  if(item==='wood') take('resin')
  if(item==='meat') {take('bone');take('hide')}
  if(item==='water' && p.gravel!=null){
    const deposits=w.gravel??={}
    const left=deposits[p.gravel]??48
    if(left && take('stone')) deposits[p.gravel]=left-1
    delete p.gravel
  }
}

// The age of peak skill is anchored to Koster et al. The slopes and
// the practice threshold for a specialist are explicit model assumptions.
export function proficiency(years) {
  return Math.max(.55,1-(years<33 ? (33-years)*.012 : (years-33)*.005))
}
export function expert(p,task) {
  const n=p.practice?.[task]??0
  if(n<50)return false
  let total=0
  for(const key in p.practice) total+=p.practice[key]
  return n>=total*.4
}

export function transmit(w,p,other,design,sample) {
  const a=w.adaptiveCulture, age=(w.time-p.born)/yearHours(w)
  const rules=w.weekly?.craft?.rules
  const mentor=rules ? rules.specialist(other,design.task) : expert(other,design.task)
  const parent=p.parents.includes(other.id)
  const complexity=design.steps.length
  if (mentor) a.mentoring++
  // Younger learners observe complex sequences before mastering them.
  sample.count+=1+(mentor ? .5 : 0)+(parent ? .25 : 0)
  if(rules && !rules.readyToCopy(p,design,age))return false
  if (age<12 && complexity>2) return false
  if (sample.count<1+complexity*1.5) return false
  if (parent) a.vertical++
  if (mentor) a.apprentices++
  if (other.generation<p.generation) a.generational++
  return true
}
export function retain(w,p) {
  if(!p.know)return
  for(const id in p.know) {
    const k=p.know[id]
    if(w.time-(k.last??k.at)<3*yearHours(w)) continue
    const task=w.innovation.designs[id].task
    if(p.tools[task]?.id===id){
      delete p.tools[task]
      delete p.wear?.[task]
    }
    delete p.know[id]
    w.adaptiveCulture.forgotten++
  }
}
