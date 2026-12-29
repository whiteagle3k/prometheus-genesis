// Treat the centre as a single reference catchment and scale to 144 km².
// Replay identical delivery requests in a neutral year, no fitted births.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {fitField,fieldEnergy} from '../web/fieldDiet.mjs'
import {fitEffort} from '../web/catchment.mjs'
import {fitCorridor} from '../web/corridor.mjs'
import {startLandscape,renewHabitat,takeWild,habitatCensus,stepKm} from '../web/settlement.mjs'
import {startTrial} from './field-trials.mjs'
import {installBasin} from './basin.mjs'

const sum=a=>a.reduce((s,n)=>s+n,0)
const table=['panel,seed,arm,load,area,opening,capacity,requested,landed,missWeeks,observed,error,bias,growth,loss,closing']
for(const panel of ['m0','m2','m1','m3']){
  const read=s=>JSON.parse(readFileSync(process.argv[2]+'/hourly/'+panel+'.'+s))
  const world=read('2'),histories=[read('1.days'),read('2.days')]
  for(const load of ['observed','extra']){
    const sample=load==='observed'?read('3.days'):JSON.parse(readFileSync(process.argv[2]+'/pressure/'+panel+'.days'))
    assert.equal(sample.length,366)
    for(const arm of ['D','R','S','L','W']){
      const field=fitField(histories)
      const area=world.region.area,scale=stepKm**2/area
      const fit=fitCorridor(histories,fitEffort(world,histories,field.seasons))
      const c={outside:true,depth:1,potential:12}
      const corridor={fit,harvest:[0,0,0]}
      const v={field:{field},rangeStudy:{residence:true},corridor,catchment:{area},rounds:{}}
      const w={quarter:8,camps:[c],people:[{tribe:0}],weekly:v}
      startLandscape(w,'area')
      v.landscape.netPlant=Math.max(0,sum(field.seasons.flatMap(s=>s.weeks).map(row=>sum(row.net))))*scale
      if(arm==='R'||arm==='S'){
        // Match only the measured opening stock. Keep D's capacity,
        // harvest penalty, quarterly renewal and food composition.
        v.landscape.opening[0]=c.wild[0]=scale*sum(field.stock)
      }
      if(arm==='L'||arm==='W')startTrial(w,histories,'L')
      if(arm==='W')installBasin(w,arm)
      let requested=0,miss=0,observed=0,error=0,bias=0,t=0
      for(const n of [92,92,91,90]){
        renewHabitat(w,1,1)
        for(let j=0;j<13;j++){
          const a=sample[t]
          t+=j===12?n-84:7
          const b=sample[t],added=load==='extra'?b.pressure.removed-a.pressure.removed:0
          const need=scale*(sum(b.crops.map((x,i)=>x-a.crops[i]))/2400+added)
          assert.ok(need>=0)
          requested+=need
          v.basin?.open(j)
          // S additionally removes the encounter penalty but keeps a finite stock.
          const got=arm==='S'?Math.min(c.wild[0],need):v.basin?v.basin.take(c,need):takeWild(w,c,0,need)
          if(arm==='S')c.wild[0]-=got
          assert.ok(got>=0 && got<=need+1e-8)
          corridor.harvest[0]+=got
          if(need-got>1e-6)miss++
          v.basin?.close()
          if(j===12)v.trial?.closeCells?.(w)
          const actual=scale*sum(b.standing.map((x,i)=>x*fieldEnergy(i)))
          observed+=actual
          error+=Math.abs(c.wild[0]-actual)
          bias+=c.wild[0]-actual
          habitatCensus(w)
        }
        w.quarter++
      }
      assert.equal(t,365)
      const land=v.landscape
      table.push([panel,world.origin,arm,load,area,land.opening[0],c.capacity[0],requested,
        corridor.harvest[0],miss,observed,error,bias,land.grown[0],land.shed??0,c.wild[0]].join(','))
      console.log(panel,arm,load,'stock error',100*error/observed,'harvest',100*corridor.harvest[0]/requested)
    }
  }
}
writeFileSync(process.argv[2]+'/basin-replay.csv',table.join('\n')+'\n')
