// Access estimates for analysis only. No path, stock or route from this
// observer is visible to an agent. Weight diagonals by their physical length.
import {bounds, gridFor} from '../src/island.js'
import {layoutFor} from '../src/earth.js'
import {plantKcal} from '../src/nutrition.js'
import {underground} from '../src/gathering.js'
import {mainlandRegions,studySeeds,rangeTrial} from '../src/annualPersistence.js'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const width=bounds.x*2+1, height=bounds.z*2+1
const index=(x,z)=>Math.round(x)+bounds.x+(Math.round(z)+bounds.z)*width
export function distances(grid,sites,km){
  const best=new Float64Array(grid.walk.length).fill(Infinity)
  // Label correcting search with a queue. Only a strictly shorter path
  // reopens a cell. Both side cells must allow walking on diagonals.
  const queue=[],queued=new Uint8Array(best.length)
  for(const p of sites){
    const i=index(p.x,p.z)
    if(!grid.walk[i])throw Error('Unwalkable starting point')
    best[i]=0
    queue.push(i)
    queued[i]=1
  }
  for(let head=0;head<queue.length;head++){
    const i=queue[head]
    queued[i]=0
    for(const dx of [-1,0,1])for(const dz of [-width,0,width]){
      const j=i+dx+dz
      if(!grid.walk[j] || (dx && dz && (!grid.walk[i+dx]||!grid.walk[i+dz])))continue
      const d=best[i]+(dx&&dz?Math.SQRT2:1)*km
      if(d<best[j]-1e-10){
        best[j]=d
        if(!queued[j]){queue.push(j);queued[j]=1}
      }
    }
  }
  return best
}
// Gross opening yield in whole units, before travel and handling. Agents
// cannot observe these island-wide totals. Each patch is counted once.
function opening(arm,seed){
  const w=rangeTrial(seed,arm)
  const d=distances(gridFor(layoutFor(w.setup)),w.tribes,w.region.km)
  const nodes=w.groves.map(g=>({
    distance:d[index(g.x,g.z)],root:underground(g.kind),
    kcal:g.available*plantKcal(g.kind,w.tribes[0].diet)
  }))
  return [2.9,4,5.7,Infinity].map(radius=>{
    const visible=nodes.filter(n=>Number.isFinite(n.distance)&&n.distance<=radius)
    return {arm,seed,radius:radius===Infinity?'connected':radius,
      patches:visible.length,kcal:visible.reduce((a,n)=>a+n.kcal,0),
      undergroundKcal:visible.reduce((a,n)=>a+(n.root?n.kcal:0),0)}
  })
}

export function describe(arm,seed){
  const w=rangeTrial(seed,arm),grid=gridFor(layoutFor(w.setup))
  const sites=w.tribes.map(c=>({id:c.id,x:c.x,z:c.z,name:c.name}))
  const d=distances(grid,sites,w.region.km)
  const area=limit=>grid.cells.filter(i=>d[i]<=limit).length*w.region.km**2
  // Compact runs identify water, high ground and the initial catchment.
  const raster=[]
  for(let i=0;i<width*height;i++){
    const v=grid.fresh[i]?1:!grid.dry[i]?0:d[i]<=2.9?3:d[i]<=4?4:d[i]<=5.7?5:2
    if(raster.length && raster.at(-2)===v)raster[raster.length-1]++
    else raster.push(v,1)
  }
  return {arm,seed,km:w.region.km,area:w.region.area,connected:area(Number.MAX_VALUE),
    short:area(2.9),middle:area(4),long:area(5.7),width,height,sites,raster}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const maps=[describe('A',6648),describe('B',6648),
    ...Object.keys(mainlandRegions).map(seed=>describe('C',+seed))]
  for(const {sites,raster,...summary} of maps)console.log(summary)
  const openingStock=maps.flatMap(m=>(m.arm==='C'?[m.seed]:studySeeds).flatMap(seed=>opening(m.arm,seed)))
  writeFileSync(process.argv[2],JSON.stringify({maps,openingStock}))
}
