// Research arms I (demonstrations) and J (independent trials). A weekly
// projection gives people work opportunities, never a global recipe book.
import {project} from '../src/craft.js'
import {adaptation,returned,retain} from '../src/adaptation.js'
import {workshop,practice,performanceOf,tryIdea,teach,refit} from '../src/innovation.js'

const year=8760
const noop=()=>{}
function ready(p){
  p.memory??=[]
  p.mood??={valence:0,confidence:0}
  p.wound??=0
  p.thirst??=0
}
function rotation(group,offset){
  if(!group.length)return []
  const n=offset%group.length
  return group.slice(n).concat(group.slice(0,n))
}

export function startCraft(w,teaching,rules=null){
  if(w.yearDays!==365 || w.innovation)throw Error('Expected fresh annual founders')
  const start=w.time
  const lab=w.innovation={...workshop(w.origin),designs:{}}
  const a=w.adaptiveCulture=adaptation()
  w.openCulture=true
  const totals={trialDays:0,partsRecovered:0,woodGathered:0,fishSessions:0,forageTrips:0,
    improvedTrips:0,improvedSessions:0,intercamp:0,passedOn:0}
  const pastFounder=new Set(),seen=new Set()
  let longest=null,deepest=null,previous=new Set(w.people.map(p=>p.id))
  // The same design can be reached independently. Keep the specific
  // inventor and time on each chain, even after its founder dies.
  const source=(p,id)=>{
    const k=p.know[id]
    return k.chain??{root:p.id,at:k.at,depth:0,path:null}
  }
  // Share the prefix while a chain is alive. Persist only the two record
  // chains as flat lists, so a long study never serializes a recursive tree.
  const history=record=>{
    if(!record)return null
    const {path,...rest}=record
    const steps=[]
    for(let node=path;node;node=node.previous){
      const {previous,...step}=node
      steps.push(step)
    }
    return {...rest,steps:steps.reverse()}
  }
  const stock=new WeakMap()
  const local=p=>!w.weekly.trial?.away?.has(p.id) && p.energy>=40 &&
    !p.ill && !(p.wound>w.time) && !p.load && p.agent.goal!=='recover' && (p.careWork??0)<.5
  const attempt=(p,c)=>{
    ready(p)
    const wood=c.wood
    refit(w,c,p)
    if(c.wood===wood && p.agent.goal==='learn' && p.practice){
      const idea=project(p,w,c)
      if(idea)tryIdea(w,p,c,idea,noop)
    }
    return c.wood<wood
  }
  function show(teacher,pupil){
    if(teacher===pupil || !teacher.demonstration || teacher.demonstration.at!==w.time)return
    const n=lab.lessons
    ready(pupil)
    teach(w,pupil,teacher,noop)
    if(lab.lessons!==n){
      const id=teacher.demonstration.id
      rules?.lesson(teacher,pupil,id)
      const k=source(teacher,id)
      const path={at:w.time,from:teacher.id,to:pupil.id,home:teacher.tribe,host:pupil.tribe,previous:k.path}
      pupil.know[id].chain={...k,depth:k.depth+1,path}
      if(teacher.tribe!==pupil.tribe)totals.intercamp++
      if(teacher.know[id].teacher!=null)totals.passedOn++
    }
  }
  return {
    rules,
    strike(p){
      totals.fishSessions++
      practice(w,p,'fish')
      const merit=performanceOf(w,p,'fish')
      if(merit)totals.improvedSessions++
      return merit
    },
    plan(r,available,busy){
      const {c,span}=r
      // Stores move with this camp, never with an unrelated settlement.
      let bench=stock.get(c)
      if(!bench)stock.set(c,bench={wood:0,fire:1})
      Object.assign(bench,{x:c.x,z:c.z})
      r.bench=bench
      const group=rotation(r.adults.filter(p=>local(p)),w.weekly.weeks+r.i)
      r.carryFactor=1
      // One workshop slot per four weeks. I and J use a four-hour job.
      // R charges per operation and for any coaching before field work.
      if(!busy && available*span>=.5 && bench.wood>=2 && (w.weekly.weeks+r.i)%4===0){
        if(rules){
          for(const p of group)ready(p)
          const days=rules.job(group,bench,available*span,rotation(r.band.filter(local),w.weekly.weeks+r.i))
          available-=days/span
          totals.trialDays+=days
        }else for(const p of group)if(attempt(p,bench)){
          available-=.5/span
          totals.trialDays+=.5
          break
        }
      }
      // One sampled worker per full weekly equivalent. The remaining
      // contribution of children, carers and part-time workers is unchanged.
      r.gatherers=group.slice(0,Math.floor(available))
      for(const p of r.gatherers){
        const tool=p.tools?.forage
        if(tool && p.wear?.forage!==0)r.carryFactor+=.1*tool.merit/available
      }
      rules?.plan(r,available)
      return available
    },
    returned(r){
      const c=r.bench
      const wood=c.wood,hide=c.materials?.hide??0
      if(r.plants>=1){
        // One usable stem and bundle of fibre from a realized load. No
        // new plants are credited and a full bench takes no more stems.
        if(c.wood<16){c.wood++;totals.woodGathered++}
        returned(w,c,{cargo:'fruit',load:1})
      }
      if(r.game*r.span>=1)returned(w,c,{cargo:'meat',load:1})
      if(r.plants>0)for(const p of r.gatherers){
        totals.forageTrips++
        practice(w,p,'forage')
        if(performanceOf(w,p,'forage'))totals.improvedTrips++
      }
      rules?.returned(r,c.wood>wood,(c.materials?.hide??0)>hide)
      totals.partsRecovered=a.collected
    },
    share(rows,links){
      if(!teaching)return
      const camps=new Map()
      for(const r of rows){
        const group=rotation(r.band.filter(p=>local(p) && w.time-p.born>=6*year),w.weekly.weeks+r.i)
        const mentor=group.find(p=>p.demonstration?.at===w.time)
        if(!mentor)continue
        const eligible=p=>p!==mentor && !p.know?.[mentor.demonstration.id]
        const student=rules && group.find(p=>eligible(p) && p.coached &&
          p.coached.task===lab.designs[mentor.demonstration.id].task && w.time-p.coached.at<year)
        const pupil=student || group.find(eligible)
        if(pupil)show(mentor,pupil)
        camps.set(r.i,mentor)
      }
      for(const [key] of links){
        const [i,j]=key.split('/').map(Number)
        const mentor=camps.get(i),r=rows.find(x=>x.i===j)
        if(!mentor || !r)continue
        const pupil=r.adults.find(p=>local(p) && !p.know?.[mentor.demonstration.id])
        if(pupil)show(mentor,pupil)
      }
    },
    census(){
      const living=new Set()
      let makers=0,users=0,active=0,inherited=0
      const current=new Set()
      for(const p of w.people){
        if(!p.know)continue
        let recent=false
        for(const [id,k] of Object.entries(p.know)){
          living.add(id)
          if(k.uses && w.time-k.last<=year){
            recent=true
            current.add(id)
            const chain=source(p,id)
            if(chain.depth){
              inherited++
              const row={...chain,id,holder:p.id,last:k.last,years:(k.last-chain.at)/year}
              if(!deepest || chain.depth>deepest.depth)deepest=row
              if(!longest || row.years>longest.years)longest=row
              if(chain.at<w.time-year && !previous.has(chain.root) && k.last>=w.time-year)pastFounder.add(id)
            }
          }
        }
        if(Object.keys(p.know).length)makers++
        if(recent)users++
      }
      previous=new Set(w.people.map(p=>p.id))
      for(const [id,s] of Object.entries(lab.stats))if(s.uses)seen.add(id)
      for(const id of living)if(seen.has(id))active++
      const designs=Object.keys(lab.first).length
      if(lab.attempts!==lab.failures+lab.discoveries || lab.crossings!==totals.intercamp ||
        (!rules && totals.trialDays*2!==lab.attempts+a.repairs))throw Error('Craft ledger mismatch')
      return {craft:{...totals,...rules?.census(),attempts:lab.attempts,failures:lab.failures,designs,
        rediscoveries:lab.discoveries-designs,used:seen.size,lessons:lab.lessons,
        generations:a.generational,vertical:a.vertical,uses:lab.uses,repairs:a.repairs,
        forgotten:a.forgotten,spent:a.spent,carriers:makers,users,living:living.size,
        livingUsed:active,afterFounder:pastFounder.size,
        current:current.size,inherited,maxDepth:deepest?.depth??0,longest:longest?.years??0}}
    },
    begin(){
      for(const p of w.people)retain(w,p)
    },
    report(){return {craft:{start,teaching,milestones:rules?.milestones,first:lab.first,stats:lab.stats,designs:lab.designs,
      afterFounder:[...pastFounder],longest:history(longest),deepest:history(deepest)}}}
  }
}
