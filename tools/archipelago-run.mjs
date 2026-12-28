import {trackFieldBalance} from '../web/fieldDiet.mjs'
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import {writeFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {study} from './weekly-study.mjs'
import {watchWorld} from '../src/annualPersistence.js'
import {studySite} from './validation-islands.mjs'
import {simplify,project} from '../web/seasonal.mjs'
import {age,fertile,year} from '../web/weeklyFamilies.mjs'
import {checkClock} from '../web/clock.mjs'
import {participants} from '../web/participants.mjs'
import {sites,panels,seedFamilies,invitation,Registry,meet,applyVisit,childSurvival} from './archipelago.mjs'

import {territory,found} from './territory.mjs'
import {harbours,contact,unload,navigationAudit} from './voyages.mjs'

const arm=process.env.EVOSIM_SETTLERS
const voyages=['B','C','return'].includes(arm)

async function run({index,panel,rep,end,root}){
  const i=sites[index],n=Number(panel.slice(1)),site=studySite(i,false)
  const founders=(w,initial)=>seedFamilies(w,initial,n,block=>
    simplify(watchWorld((site.seed^Math.imul(block,0xa511e9b3))>>>0,false,true,true,true,true,true,site.layout),true))
  const {value:w,done}=await study(i,'i','B',root+'/hourly/h'+i+'.2','1000','B',null,founders).next()
  assert.ok(done && w.people.length===n && w.weekly.adaptiveKin)
  const v=w.weekly,stats=v.stats
  trackFieldBalance(v.field.field)
  v.recentKin=true
  v.archipelago=true
  if(!panel.startsWith('L'))v.childLoad=childSurvival
  stats.loadDeaths=0
  v.strait={migrants:{},children:0}
  const travel={invitations:0,arrivals:0,departures:0,travel:0,families:0,familyMembers:0,visits:0,hosted:0}
  if(arm){
    Object.assign(travel,{colonies:0,settlers:0,scouts:0,returns:0,sent:0,received:0,
      exchanges:0,aid:0,gifts:0,crossPairs:0})
    w.onNewPair=(a,b)=>{if(!!a.crossed!==!!b.crossed)travel.crossPairs++}
  }
  if(arm && arm!=='A'){
    assert.ok(['pooled','patches','land','effort','division','B','C','return'].includes(arm))
    // C uses the fitted output per workday without a second trip charge.
    v.catchment.grounds=territory(w,arm==='C'?'land':arm)
    if(voyages || arm==='division')v.found=found
  }
  let generation=0,days=0,base=0
  w.onNewborn=p=>{generation=Math.max(generation,p.generation)}
  w.onWeek=r=>{days+=r.band.length*r.span}
  const backend=participants({EVOSIM_ENTITIES:'native',...process.env})
  assert.ok(backend)
  const annual=[]
  const start=w.time
  const hash=createHash('sha256')
  hash.update(JSON.stringify(w.people.map(p=>[p.id,p.born,p.parents,p.sex,p.genes,p.loadVariants])))
  const initial=hash.digest('hex')
  try{
    for(let y=0;y<=end;y++){
      if(y)for(let q=0;q<4;q++){
        if(q===1){
          const baseInvite=invitation(panel,rep,y,index)
          const call=baseInvite??(voyages?invitation(panel,rep,y,index,1):null)
          if(call){
            const request={...call,baseCall:!!baseInvite,index,time:w.time,base,records:w.lineage.slice(base),people:w.people,
              familyCalendar:!!w.familyCalendar,camps:voyages?harbours(w):w.camps.map(c=>({lots:c.lots??[]})),
              away:v.relief.trips.flatMap(t=>t.crew)}
            parentPort.postMessage(request)
            const [change]=await once(parentPort,'message')
            if(voyages){
              if(baseInvite)travel.invitations++
              unload(w,change,travel)
            }else applyVisit(w,change,travel)
            base=w.lineage.length
          }
        }
        await project(w,w.setup,backend)
      }
      checkClock(w)
      assert.equal(w.time,start+y*year)
      assert.equal(w.people.length,n+w.counts.births-w.counts.deaths+travel.arrivals-travel.departures)
      assert.equal(w.counts.births,stats.observedBirths)
      const live=new Map(w.people.map(p=>[p.id,p]))
      assert.equal(live.size,w.people.length)
      const pairs=w.people.filter(p=>{
        const f=live.get(p.partner)
        return p.sex && f && f.partner===p.id && f.tribe===p.tribe && fertile(w,p) && fertile(w,f)
      }).length
      const children=w.people.filter(p=>age(w,p)<18).length
      const {births,deaths,hungerDeaths}=w.counts
      const {loadDeaths,doubleBirths,eligibleDays,pairedDays,kinBlockedDays}=stats
      annual.push({year:y,people:w.people.length,pairs,children,births,deaths,hungerDeaths,days,
        loadDeaths,doubleBirths,generation,eligibleDays,pairedDays,kinBlockedDays,
        immigrantChildren:v.strait.children,...travel,
        ...(arm?{
          unmatchedDays:stats.unmatchedDays,remoteDays:stats.remoteDays,
          women:w.people.filter(p=>p.sex && fertile(w,p)).length,
          men:w.people.filter(p=>!p.sex && fertile(w,p)).length,
          elders:w.people.filter(p=>age(w,p)>=55).length,
          camps:new Set(w.people.map(p=>p.tribe)).size,
          splits:w.social.stats.splits,mergers:w.social.stats.mergers
        }:{})})
      if(y && y%100===0)parentPort.postMessage({progress:y,index,people:w.people.length})
    }
    const weather=createHash('sha256').update(JSON.stringify([v.rangeStudy.weather.calendar,v.clock.events.calendar])).digest('hex')
    const {peak,naivePeak}=v.field.field.compensated
    parentPort.postMessage({result:{index,seed:w.origin,initial,weather,annual,peak,naivePeak,spatialError:v.catchment.grounds?.peak}})
  }finally{await backend.close()}
}

async function network(root,panel,rep,end,out){
  assert.ok(panels.includes(panel) && [1,2].includes(rep) && Number.isInteger(end) && end>0 && end<=5000)
  const registry=new Registry(),routes=new Map(),pending=new Map()
  const workers=sites.map((_,index)=>new Worker(new URL(import.meta.url),{workerData:{root,panel,rep,end,index}}))
  const results=[],navigation=voyages?navigationAudit():undefined
  try{
    await Promise.all(workers.map((worker,i)=>new Promise((resolve,reject)=>{
      worker.on('error',reject)
      worker.on('exit',code=>code===0 && results[i]?resolve():reject(Error('Island '+i+' exit '+code)))
      worker.on('message',m=>{
        try{
          if(m.result){results[i]=m.result;return}
          if(m.progress){console.error(i,m.progress,m.people);return}
          const key=m.y+'/'+m.slot
          const peer=pending.get(key)
          if(!peer){pending.set(key,m);return}
          pending.delete(key)
          const [a,b]=i<m.peer?[m,peer]:[peer,m]
          const [left,right]=voyages?contact(routes,registry,a,b,panel.startsWith('S'),navigation,arm==='return'):
            meet(registry,a,b,panel.startsWith('S'))
          workers[a.index].postMessage(left)
          workers[b.index].postMessage(right)
        }catch(e){reject(e)}
      })
    })))
    assert.equal(pending.size,0)
    for(let y=0;y<=end;y++){
      const sum=k=>results.reduce((a,r)=>a+r.annual[y][k],0)
      assert.equal(sum('arrivals'),sum('departures'))
      if(arm)assert.ok(Math.abs(sum('sent')-sum('received'))<1e-6)
      assert.equal(sum('visits'),sum('hosted'))
      assert.equal(sum('travel'),2*(sum('departures')+sum('visits')))
    }
    writeFileSync(out+'.part',JSON.stringify({arm,panel,rep,end,results,navigation}))
    renameSync(out+'.part',out)
  }finally{await Promise.all(workers.map(worker=>worker.terminate()))}
}
if(isMainThread){
  const [root,panel,rep,end,out]=process.argv.slice(2)
  await network(root,panel,+rep,+end,out)
}else await run(workerData)
