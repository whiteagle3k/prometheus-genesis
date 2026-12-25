// Fixed 720-hour windows plus an exact final window. Keep raw counters
// outside the world so observing the control cannot change its checksum.
import {clearPath,dist} from '../src/island.js'
import {edibleKg} from '../src/calibration.js'
import {writeFileSync} from 'node:fs'

export function watchSearch(w,path){
  const ring=[],start=w.time
  const sums={hours:0,solo:0,boar:0,medium:0}
  const b=w.links.wolves
  const snapshot=()=>({...sums,at:w.time-start,spent:b.spent,intake:b.eaten,
    attacks:w.packs.attempts,kills:w.packs.kills.reduce((a,b)=>a+b,0),
    boarKills:w.riverFood.stats.wolfBoar,deerKills:w.riverFood.stats.wolfDeer,
    pursuit:w.access.pursuits,search:w.access.search,rest:w.access.resting})
  const windows=[]
  return {
    before(){
      const wolves=w.animals.filter(a=>a.kind===7 && !a.dead)
      const n=w.time-start
      const base=ring[n%720]=snapshot()
      base.size=wolves.length
      const pigs=w.animals.filter(a=>a.kind===1 && !a.dead)
      base.pigs=pigs.length
      for(const wolf of wolves){
        sums.hours++
        if(!wolves.some(q=>q!==wolf && q.pack===wolf.pack && dist(q,wolf)<8 && clearPath(wolf,q)))sums.solo++
        let seen=false
        for(const a of pigs){
          if(a.evade>w.time || dist(wolf,a)>=13 || !clearPath(wolf,a))continue
          seen=true
          const kg=edibleKg(w,a,true)
          if(kg>=10 && kg<=35){sums.medium++;break}
        }
        if(seen)sums.boar++
      }
    },
    after(last){
      const n=w.time-start
      if(n%720 && !last)return
      const row=snapshot(),base=ring[n%720]??ring[0]
      for(const k of Object.keys(row))row[k]-=base[k]
      delete row.at
      windows.push({end:n,size:base.size,pigs:base.pigs,...row})
      if(last)writeFileSync(path,JSON.stringify(windows),{flag:'wx'})
    }
  }
}
