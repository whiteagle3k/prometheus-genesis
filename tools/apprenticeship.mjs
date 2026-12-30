// Optional R protocol. Individuals see only their own work and the designs
// they were taught. No access to historical milestones or the world archive.
import {bill,shapeOf,project} from '../src/craft.js'
import {practice,performanceOf,refit,tryIdea} from '../src/innovation.js'
import {returned} from '../src/adaptation.js'
import {roots} from '../web/fieldDiet.mjs'

const year=8760
const ops=['split','bend','taper','heat','weave','abrade']
const tasks=['forage','fish','dig','smooth']
const total=a=>a.reduce((s,n)=>s+n,0)
const clamp=x=>Math.min(1,Math.max(0,x))

// A second pass over local patches only. An ordinary positive return of the
// same root is required. Existing distant travel, food caps and competitors
// keep priority. All additional harvest debits the same field as ordinary work.
export function digRoots(patches,rows,taken){
  let extra=0
  for(const [j,r] of rows.entries()){
    const n=total(taken[j]),d=r.dig
    d.initial=taken[j].slice()
    d.base=0
    for(const i of roots)d.base+=taken[j][i]
    d.rate=n && d.base?Math.min(d.benefit,Math.max(0,d.cap-n)/d.base):0
    d.extra=0
  }
  if(!rows.some(r=>r.dig.rate))return 0
  const pool=new Float64Array(15*rows.length)
  for(const {row,i,users} of patches)if(roots.has(i) && row.stock>0){
    for(const u of users)if(u.eff===1)pool[15*u.j+i]+=row.stock
  }
  for(const {row,i,users} of patches)if(roots.has(i) && row.stock>0){
    let asked=0
    for(const u of users){
      const j=u.j
      u.claim=u.eff===1?rows[j].dig.rate*rows[j].dig.initial[i]*row.stock/pool[15*j+i]:0
      asked+=u.claim
    }
    const scale=asked>row.stock?row.stock/asked:1
    let removed=0
    for(const {j,claim} of users)if(claim){
      const n=claim*scale
      taken[j][i]+=n
      rows[j].dig.extra+=n
      rows[j].request+=n
      removed+=n
    }
    if(removed>row.stock+1e-8)throw Error('Root stock overdrawn')
    row.stock=Math.max(0,row.stock-removed)
    extra+=removed
  }
  return extra
}

// A shaft and a shaped point take about five hours in this protocol.
// Repetition cannot create unlimited surface area or strength.
export function score(task,steps){
  if(new Set(steps).size!==steps.length)return 0
  const s=shapeOf(steps.filter(k=>k!=='abrade'))
  const hard=steps.includes('bone'),rounded=steps.includes('abrade')
  const tip=s.tip*(rounded?.4:1),strength=Math.min(1.35,s.strength)
  const value={
    forage:(s.cover+.5*s.curve)*strength,
    fish:(tip+.35*s.curve)*strength,
    dig:tip*strength**2*s.mass,
    smooth:hard && rounded?(strength+.25*s.curve)/(1+tip):0
  }[task]
  return Math.round(1000*clamp(1-Math.exp(-Math.max(0,value-.055*steps.length-.08*s.mass))))/1000
}

export function hoursFor(steps,experience,refitting=false){
  const shaping=steps.filter(x=>ops.includes(x)).length
  const labour=4+shaping+bill(steps).length
  return labour*(refitting?.75:1)*(1-.2*clamp(experience/90))
}

function proposal(p,c){
  let best
  for(const task of tasks){
    const prev=p.tools?.[task],trial=p.trials?.[task],n=trial?.attempts??0
    const available=(p.practice?.[task]??0)-(trial?.spent??0)
    const cost=Math.ceil((3+(prev?.steps.length??0)**2)/(.5+p.genes.learn))
    if(available<cost)continue
    const pressure=available/cost*(1+clamp((p.benchHours?.[task]??0)/90))
    if(best && best.pressure>=pressure)continue
    const offset=p.id+Math.floor(p.genes.dexterity*ops.length)
    const base=prev?.steps.filter(k=>ops.includes(k))??[]
    const candidates=ops.filter(k=>!base.includes(k))
    const donor=Object.values(p.tools??{}).find(tool=>tool!==prev && tool.steps.some(k=>candidates.includes(k)))
    const borrow=donor && n%3===2 && donor.steps.find(k=>candidates.includes(k))
    const next=borrow || candidates[(offset+n)%candidates.length]
    const form=base.slice()
    if(next)form.splice((offset+n)%(form.length+1),0,next)
    else if(form.length>1)form.push(form.shift())
    const have=k=>c.materials?.[k]>0
    const joints=['fibre','resin'].filter(have)
    const inserts=['bone','hide'].filter(have)
    if(task==='smooth' && (!have('bone') || !joints.length))continue
    const parts=prev?bill(prev.steps):[]
    if(joints.length && inserts.length && (n%2 || task==='smooth')){
      const joint=joints[(offset+Math.floor(n/2))%joints.length]
      const insert=task==='smooth'?'bone':inserts[(offset+Math.floor(n/4))%inserts.length]
      form.push(joint,insert)
    }else if(parts.length && parts.every(have))form.push(...parts)
    if(!form.length)continue
    const id=[task,...form].join('-')
    const needs=[prev?.id,borrow?donor.id:null].filter(Boolean)
    best={task,steps:form,id,needs,cost,pressure,name:task+' · '+form.join(' → ')}
  }
  return best
}

export function apprenticeship(w){
  const stats={specialistJobs:0,specialistLessons:0,trainedImprovements:0,passedImprovements:0,
    coachingHours:0,youthSessions:0,improvedAcrossGenerations:0,usedRefinements:0,maxRefinements:0,
    recombinations:0,compositeBuilds:0,prepared:0,lined:0,rootExtra:0,assemblyHours:0}
  const milestones={}
  const used=new Set()
  const note=(p,id)=>{
    const k=p.know[id]
    if(!k.origin || !k.uses || k.counted)return
    k.counted=true
    const origin=k.origin
    if(!used.has(id)){
      stats.usedRefinements++
      used.add(id)
    }
    if(origin.depth>stats.maxRefinements){
      stats.maxRefinements=origin.depth
      milestones.line=origin.steps
    }
  }
  const focus=(p,task)=>{
    const hours=p.benchHours
    return hours && hours[task]>=90 && hours[task]>=total(Object.values(hours))*.5
  }
  const life=(p,c,design)=>{
    const {steps,task}=design
    let wear=96
    if(steps.includes('hide') && c.finished>0){
      c.finished--
      wear+=24
      stats.lined++
    }
    if(bill(steps).length)stats.compositeBuilds++
    p.wear[task]=wear
  }
  const record=(p,task)=>{
    const tool=p.tools?.[task]
    if(!tool || !p.know?.[tool.id]?.uses)return
    milestones[task]??={year:(w.time-start)/year,steps:tool.steps}
  }
  const start=w.time
  const uses={dig:0,smooth:0}
  return {
    project:proposal,score,specialist:focus,
    readyToCopy(p,d,age){
      return !bill(d.steps).length || (age>=12 && (p.practice?.[d.task]??0)>=3)
    },
    job(group,c,days,students=[]){
      const jobs=[]
      for(const p of group){
        if(p.hunger>=53 || p.thirst>=52)continue
        const worn=Object.keys(p.wear??{}).find(k=>!p.wear[k] && bill(p.tools[k].steps).every(m=>c.materials?.[m]>0))
        const idea=worn?p.tools[worn]:p.agent.goal==='learn' && p.practice?project(p,w,c):null
        if(!idea)continue
        const task=idea.task,h=p.benchHours?.[task]??0
        const hours=hoursFor(idea.steps,h,!!worn)
        if(hours>8*days)continue
        // Rotated order breaks ties. Experienced makers get first use of
        // the bench, unless they have been taking every opportunity.
        const wait=Math.min(1,(w.time-(p.lastBench??-Infinity))/(365*24))
        jobs.push({p,idea,worn,hours,rank:(worn?.3:0)+.45*clamp(h/90)+wait})
      }
      for(const {p,idea,worn,hours} of jobs.sort((x,y)=>y.rank-x.rank)){
        const before=c.wood,task=idea.task
        if(worn)refit(w,c,p,worn)
        else tryIdea(w,p,c,idea,()=>{})
        if(c.wood===before)continue
        if(focus(p,task))stats.specialistJobs++
        p.lastBench=w.time
        const hoursByTask=p.benchHours??={}
        hoursByTask[task]=(hoursByTask[task]??0)+hours
        stats.assemblyHours+=hours
        // The helper rehearses a task, never receives the design for free.
        // Debit an hour for each participant even if the trial failed.
        const novice=students.find(q=>q.id!==p.id && w.time-q.born>=12*year && w.time-q.born<18*year)
        const coaching=novice && hours+2<=8*days?2:0
        if(coaching){
          practice(w,novice,task)
          novice.coached={task,at:w.time}
          stats.coachingHours+=coaching
          stats.youthSessions++
        }
        if(worn || p.tools?.[task]?.id===idea.id){
          life(p,c,idea)
          if(!worn){
            if(idea.needs.length>1)stats.recombinations++
            const parent=idea.needs.find(id=>p.know?.[id]?.teacher!=null)
            if(parent){
              const prior=p.know[parent]
              stats.trainedImprovements++
              if(prior.older)stats.improvedAcrossGenerations++
              const origin=prior.origin
              const step={year:(w.time-start)/year,teacher:prior.teacher,maker:p.id,from:parent,to:idea.id,
                older:prior.older,task}
              p.know[idea.id].origin={depth:(origin?.depth??0)+1,steps:[...origin?.steps??[],step]}
            }
          }
        }
        return (hours+coaching)/8
      }
      return 0
    },
    lesson(teacher,pupil,id){
      if(focus(teacher,w.innovation.designs[id].task))stats.specialistLessons++
      pupil.know[id].older=teacher.generation<pupil.generation
      if(teacher.know[id].origin){
        stats.passedImprovements++
        pupil.know[id].origin=teacher.know[id].origin
      }
    },
    plan(r,available){
      const group=r.gatherers
      let benefit=0
      for(const p of group)if(p.wear?.dig>0)benefit+=.08*p.tools.dig.merit/available
      r.dig={benefit,cap:0}
    },
    returned(r,newStem,newHide){
      const c=r.bench
      if(newStem)returned(w,c,{cargo:'wood',load:1})
      if(r.dig.base>0)for(const p of r.gatherers){
        practice(w,p,'dig')
        if(performanceOf(w,p,'dig')){uses.dig++;record(p,'dig')}
      }
      stats.rootExtra+=r.dig.extra
      if(newHide && r.gatherers.length){
        const p=r.gatherers.find(x=>x.wear?.smooth>0)??r.gatherers[0]
        practice(w,p,'smooth')
        if(performanceOf(w,p,'smooth')){
          c.finished=(c.finished??0)+1
          stats.prepared++
          uses.smooth++
          record(p,'smooth')
        }
      }
      // A failed assembly can consume a hide without yielding a usable tool.
      c.finished=Math.min(c.finished??0,c.materials?.hide??0)
    },
    census(){
      for(const p of w.people)if(p.know)for(const id in p.know)note(p,id)
      const specialists=w.people.filter(p=>tasks.some(k=>focus(p,k))).length
      return {...stats,...uses,specialists}
    },
    milestones
  }
}
