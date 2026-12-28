import {familyBudget,milkAccounts} from '../web/weeklyCalibration.mjs'
import {inside} from '../web/weeklyFamilies.mjs'

const kcal=2400
const sum=(list,f)=>list.reduce((s,x)=>s+f(x),0)
const local=w=>w.people.filter(p=>inside(w,p))

// Observe the actual units crossing the boundary. Do not initialize any
// additional attributes on the participants for the control.
export function scaleAudit(w,arm){
  const quarterly=[]
  const people=local(w)
  const saved=sum(people,p=>p.reserve??0)
  const copy={...w,weekly:{...w.weekly,stats:{...w.weekly.stats}}}
  const family=familyBudget(copy,people.map(p=>({...p})))
  const accounts=milkAccounts(copy,{family,span:1,need:1,balance:0,c:{}})
  const converted=sum(accounts,a=>a.unit*kcal*a.start)
  if(w.weekly.scale?.reserves && Math.abs(saved-converted)>1e-4)
    throw Error('Reserve mismatch at handoff')
  // Keep the legacy conversion for measurement only, outside world state.
  const estimated=new Map()
  w.onRation=(p,r,personal,start)=>{
    if(r.c.outside)return
    const base=r.family.find(x=>x.p===p).base
    estimated.set(p.id,p.reserveDays*base)
    if(w.weekly.provision){
      const q=quarterly[w.quarter%4]??={}
      q.withdrawn=(q.withdrawn??0)+base*Math.min(personal,Math.max(0,start))
      const quick=p.quickKcal??0
      if(!(quick>=0 && quick<=Math.max(0,p.netKcal)+1e-5))throw Error('Invalid short-term balance')
    }
  }
  w.onScale=(r,{draw,gain,paid,excess,drying})=>{
    const i=w.quarter%4
    const q=quarterly[i]??={}
    const add=(k,n)=>q[k]=(q[k]??0)+n
    const gross=r.grossLand??r.production
    const transfer=r.balance-(r.production+r.fish+r.openingStock-r.spoiled-r.need*r.span)
    const served=Math.min(r.need*r.span,Math.max(0,r.balance+r.need*r.span))
    const net=r.production+r.fish+r.openingStock+transfer-r.spoiled
    const use=served+paid+r.c.stock+r.c.preserved+excess+drying
    if(Math.abs(Math.max(0,net)-use)>1e-6 || gain>paid+1e-6)throw Error('Unbalanced inventory')
    add('personDays',r.band.length*r.span)
    add('plant',(gross-r.game*r.span)*kcal)
    add('game',r.game*r.span*kcal)
    add('fish',r.fish*kcal)
    add('landed',r.production*kcal)
    add('transfer',transfer*kcal)
    add('waste',(r.spoiled+drying+excess)*kcal)
    add('spoil',r.spoiled*kcal)
    add('excess',excess*kcal)
    add('eaten',(served+paid)*kcal)
    add('demand',r.need*r.span*kcal)
    add('refill',gain*kcal)
    add('draw',draw*kcal)
    add('conversion',(paid-gain)*kcal)
  }
  let hunger=w.counts.hungerDeaths
  return {report:{arm,saved,converted,quarterly},finish(){
    const row=quarterly[(w.quarter-1)%4]??={}
    row.hunger=w.counts.hungerDeaths-hunger
    hunger=w.counts.hungerDeaths
    row.people=local(w).length
    row.reserve=sum(local(w),p=>Math.max(0,p.netKcal??estimated.get(p.id)??p.reserve??0))
    row.stock=sum(w.camps,c=>c.outside?0:((c.stock??0)+(c.preserved??0))*kcal)
  }}
}
