// Sidecar only. No trace, callback, or extra random draw in a game save.
import {readFileSync,writeFileSync} from 'node:fs'
import {dist} from '../src/island.js'
import {totalKcal} from '../src/nutrition.js'

export function hungerTrace(w,path,previous){
  const ring=previous?JSON.parse(readFileSync(previous+'.ring')):{}
  const traces=[]
  const costs=new Map(), meals=new Map()
  w.onCost=(p,kcal)=>costs.set(p.id,kcal)
  const meal=(p,kcal)=>meals.set(p.id,(meals.get(p.id)??0)+kcal)
  const capture=(p,c)=>{
    if(p.reason!=='Hunger')return
    const history=ring[p.id]??[]
    const days=[]
    for(let i=0;i<history.length;i+=24){
      const rows=history.slice(i,i+24)
      const actions={},reasons={}
      let km=0,spent=0,intake=0,empty=0,loaded=0,far=0
      for(const [hour,action,reason,x,z,home,stock,cost,got,load] of rows){
        actions[action]=(actions[action]??0)+1
        reasons[reason]=(reasons[reason]??0)+1
        spent+=cost
        intake+=got
        if(!stock)empty++
        if(load)loaded++
        if(home>1)far++
      }
      for(let j=1;j<rows.length;j++)km+=Math.hypot(rows[j][3]-rows[j-1][3],rows[j][4]-rows[j-1][4])*w.region.km
      const end=rows.at(-1)
      days.push({start:rows[0][0],hours:rows.length,camp:end[13],actions,
        reason:Object.keys(reasons).sort((a,b)=>reasons[b]-reasons[a])[0],
        x:+end[3].toFixed(2),z:+end[4].toFixed(2),km:+km.toFixed(2),spent,intake,empty,loaded,far,
        hunger:end[10],reserve:end[11],hp:end[12]})
    }
    traces.push({id:p.id,hour:w.time-8,days})
  }
  return {
    capture,
    before(){
      for(const c of w.tribes)c.onMeal=meal
    },
    after(){
      for(const p of w.people){
        if(p.died){delete ring[p.id];continue}
        const c=w.tribes[p.tribe]
        const list=ring[p.id]??=[]
        if(list.length===720)list.shift()
        list.push([w.time-8,p.action??'none',p.reason??'',p.x,p.z,dist(p,c)*w.region.km,
          totalKcal(c.diet.stock),costs.get(p.id)??0,meals.get(p.id)??0,
          p.load>0,Math.round(p.hunger),Math.round(p.reserve??0),Math.round(p.hp),p.tribe])
      }
      costs.clear()
      meals.clear()
    },
    finish(){
      writeFileSync(path+'.audit',JSON.stringify(traces))
      writeFileSync(path+'.ring',JSON.stringify(ring))
    }
  }
}
