import { demoIsland } from '../web/geminiDemo.mjs'
import { studySeeds } from '../src/annualPersistence.js'
import { tick } from '../src/world.js'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const seeds=studySeeds
export const make=demoIsland
export const checksum=w=>createHash('sha256').update(JSON.stringify(w)).digest('hex')
export function observe(w,day,arm,integral) {
  const people=w.people.filter(p=>!p.died)
  const carriers=people.filter(p=>Object.keys(p.know??{}).length)
  const tech=new Set(carriers.flatMap(p=>Object.keys(p.know)))
  const camps=new Set(people.map(p=>p.tribe))
  const causes={}
  let childrenLost=0
  for(const p of w.people) if(p.died) {
    causes[p.reason]=(causes[p.reason]??0)+1
    if(p.died-p.born<15*8760) childrenLost++
  }
  const lab=w.innovation, living=w.living
  return {seed:w.origin,arm,day,population:people.length,founders:people.filter(p=>p.id<72).length,
    hoursLived:integral,camps:camps.size,initialCamps:[...camps].filter(t=>t<6).length,
    children:people.filter(p=>w.time-p.born<15*8760).length,
    ...w.counts,childrenLost,hunger:causes.Hunger??0,thirst:causes.Thirst??0,
    invented:Object.keys(lab.first).length,retained:tech.size,carriers:carriers.length,
    lessons:lab.lessons,uses:lab.uses,between:lab.crossings,
    signalUsers:people.filter(p=>Object.keys(p.words).length).length,
    local:living.local,teacher:living.teacher,student:living.learned,
    causes,tech:[...tech].sort(),first:Object.fromEntries(Object.entries(lab.first).map(([k,v])=>[k,v.at])),
    climate:w.climate.seed}
}

export function census(dir,seed,arm,years) {
  if(!seeds.includes(seed)||!['A','B','C'].includes(arm)||!Number.isInteger(years)||years<1||years>200)
    throw Error('Invalid run')
  mkdirSync(dir,{recursive:true})
  const w=make(seed), start=w.time
  const path=join(dir,arm+'-'+seed+'.ndjson')
  const stamp=performance.now()
  let integral=0
  const log=(day,flag='a')=>{
    const row=observe(w,day,arm,integral)
    if(day===0||day%365===0) row.hash=checksum(w)
    writeFileSync(path,JSON.stringify(row)+'\n',{flag})
    console.log(arm,seed,day,row.population,row.teacher,row.student,Math.round((performance.now()-stamp)/1000))
  }
  log(0,'wx')
  return {w, step(){
    integral+=w.people.length-w.counts.deaths
    const day=(w.time-start)/24
    if([7,30,90,180,270].includes(day)||day%365===0) log(day)
  }}
}
if(process.argv[1]?.endsWith('/living-census.mjs')){
  const [dir,seed,years]=process.argv.slice(2)
  const {w,step}=census(dir,+seed,'A',+years)
  for(let i=0;i<years*8760;i++) {tick(w);step()}
}
