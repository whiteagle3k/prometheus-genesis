// These experiments belong to explicit A/B forks only. A reference date is
// an experimental constraint, never a claim about a universal first inventor.
import entries from './inventions.json' with {type:'json'}
import {yearHours} from './species.js'
import {height,rand,clamp} from './island.js'

export const trials=entries.filter(row=>row.trial)
export const policies={
  dated:'Use the evidence date',
  earlier:'Allow 30,000 years earlier',
  skills:'Allow whenever skills emerge',
  supplied:'Supply one prototype per camp',
}
const effects={
  axe:'Wood collection can take one hour instead of two.',
  wheel:'One loaded traveller per camp and hour tires less on gentle, dry routes.',
  travois:'One loaded traveller per camp and hour tires less on gentle routes.',
  hearth:'Shelter slows the loss of heat in a burning hearth.',
  granary:'A ventilated store lowers the daily food spoilage rate.',
}
export const interventions=Object.fromEntries(trials.flatMap(r=>Object.keys(policies).map(policy=>[
  r.id+'-'+policy,{name:r.title,text:effects[r.id],technology:r.id,policy}
])))
export function evidenceAge(row){
  const {fromYear:n,unit}=row.dates
  return unit==='BCE'?n+1949:unit==='CE'?1950-n:n
}
export function eligible(w,row,policy){
  const age=75000-Math.floor((w.time-8)/yearHours(w))
  return policy==='skills'||policy==='supplied'||age<=evidenceAge(row)+(policy==='earlier'?30000:0)
}
export function workshop(w,alive,log){
  const rule=w.conditions
  const row=trials.find(r=>r.id===rule.technology)
  if(!row)return
  const key=rule.id+'@'+rule.until
  if(w.workshop?.key!==key){
    const base=w.workshop
    w.workshop={key,sites:{},attempts:base?.attempts??0,adoptions:base?.adoptions??0,uses:base?.uses??0,
      seed:(w.seed^rule.until^0x287a2f)>>>0}
  }
  const lab=w.workshop
  if(!eligible(w,row,rule.policy))return
  const supplied=rule.policy==='supplied'
  for(const [id,c] of w.tribes.entries()){
    if(!c.size || lab.sites[id])continue
    const adults=alive.filter(p=>p.tribe===id && w.time-p.born>=16*yearHours(w))
    if(!adults.length)continue
    let maker=adults[0]
    if(!supplied){
      // A single workshop attempt per camp per day. Only present practitioners
      // can contribute operations. A failed trial still spends materials.
      if(w.time%24!==10 || c.wood<2)continue
      const crew=adults.filter(p=>p.energy>=35 && p.hunger<70 && !p.load &&
        !p.fieldTrip && !p.expedition && Math.hypot(p.x-c.x,p.z-c.z)<1)
      const steps=new Set(crew.flatMap(p=>Object.values(p.tools??{}).flatMap(d=>d.steps)))
      if(!row.trial.every(step=>steps.has(step)))continue
      maker=crew.reduce((a,b)=>a.genes.learn>b.genes.learn?a:b)
      lab.attempts++
      c.wood--
      maker.energy-=5
      const chance=clamp(.015+.035*maker.genes.learn+.025*maker.genes.dexterity+
        .005*Math.min(6,crew.length),0,.12)
      if(rand(lab)>=chance)continue
    }
    lab.sites[id]={at:w.time,owner:maker.id,usedAt:-1}
    lab.adoptions++
    log(w,maker,c.name+' · '+row.title+' · '+(supplied?'Supplied prototype':maker.name),'life')
  }
}

// One working device per camp. Count applications separately from acquisition.
export function applyDevice(w,id,technology){
  if(w.conditions?.technology!==technology)return false
  const site=w.workshop?.sites[id]
  if(!site || site.usedAt===w.time)return false
  site.usedAt=w.time
  w.workshop.uses++
  return true
}
export function haulSaving(w,p,haul,distance){
  const type=w.conditions?.technology
  if((type!=='wheel' && type!=='travois') || !haul?.load || distance<=0 || p.lastX==null ||
    p.fieldTrip || w.time-p.born<16*yearHours(w))return 0
  const slope=Math.abs(height(p.x,p.z)-height(p.lastX,p.lastZ))/distance
  if(type==='wheel'?(w.weather||slope>.12):slope>.35)return 0
  return applyDevice(w,p.tribe,type)?(type==='wheel'?.6:.35):0
}
