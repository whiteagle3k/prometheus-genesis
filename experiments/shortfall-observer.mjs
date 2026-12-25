import {attachAudit} from './winter-audit.mjs'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

// One bout groups consecutive food work of the same kind for one resident.
// Include loaded returns and charge failed attempts. A delivery can follow
// an interruption, so aggregate net returns across all bouts of each kind.
export function shortfallObserver(w,arm,seed,mode,out){
  const file=join(out,[arm,mode,seed].join('-')+'.losses')
  const counters=()=>({hours:0,bouts:0,cost:0,km:0,loaded:0,delivered:0,loads:0,field:0})
  const work=[counters(),counters(),counters()]
  const crops=Array(15).fill(0)
  // Delivery happens at the end of a move, which is billed next tick.
  // Keep the outing open through interruptions while carrying the load.
  const trips=new Map()
  const results=work.map(()=>({outings:0,losses:0,deficit:0,profit:0}))
  function close(id,t){
    const r=results[t.i]
    r.outings++
    if(t.net<0){r.losses++;r.deficit-=t.net}
    else r.profit+=t.net
    trips.delete(id)
  }
  function book(p,i,amount){
    if(!w.shortfall)return
    let t=trips.get(p.id)
    if(t && (t.i!==i || t.end<w.time)){
      close(p.id,t)
      t=null
    }
    if(!t)trips.set(p.id,t={i,net:0,end:Infinity})
    t.net+=amount
    return t
  }
  let count=0
  if(mode==='settled'){
    writeFileSync(file,'',{flag:'wx'})
    attachAudit(w,arm,seed,loss=>{
      count++
      writeFileSync(file,JSON.stringify(loss)+'\n',{flag:'a'})
    },true)
    const last=[],cost=w.onCost,intake=w.onIntake
    w.onCost=(p,kcal,i,distance,haul)=>{
      cost(p,kcal)
      if(i==null){
        const t=trips.get(p.id)
        if(t && !haul?.load)close(p.id,t)
        return
      }
      book(p,i,-kcal)
      const t=work[i]
      if(last[p.id]?.at!==w.time-1 || last[p.id].i!==i)t.bouts++
      last[p.id]={at:w.time,i}
      t.hours++
      t.cost+=kcal
      t.km+=distance*w.region.km
      if(haul?.load)t.loaded++
    }
    w.onIntake=(p,kcal,type)=>{
      intake(p,kcal,type)
      if(type==='field'){work[0].field+=kcal;book(p,0,kcal)}
    }
    for(const c of w.tribes)c.diet.onReturn=(p,i,kcal)=>{
      if(w.shortfall)book(p,i,kcal).end=w.time+1
      work[i].loads++
      work[i].delivered+=kcal
      if(i===0)crops[p.plant]+=kcal
    }
  }
  return {census(row,final){
    assert.equal(count,row.hunger)
    if(final)for(const [id,t] of trips)close(id,t)
    const metrics={}
    for(const [i,name] of ['plant','meat','fish'].entries()){
      assert.equal(work[i].delivered,row[name])
      if(w.shortfall){
        const r=results[i]
        if(final)assert.equal(r.profit-r.deficit,work[i].delivered+work[i].field-work[i].cost)
        for(const [k,v] of Object.entries(r))metrics[name+'_'+k]=v
      }
      for(const [key,n] of Object.entries(work[i]))metrics[name+'_'+key]=n
    }
    assert.equal(work[0].field,row.field)
    assert.equal(crops.reduce((a,b)=>a+b),row.plant)
    crops.forEach((v,i)=>metrics['crop'+i]=v)
    if(w.shortfall)Object.assign(metrics,w.shortfall)
    return metrics
  }}
}
