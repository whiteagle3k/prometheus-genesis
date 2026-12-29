// Feed each fixed central camp the requests implied by hourly year three.
// No refit, no extra households, and no use of logged outcomes in decisions.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {fieldEnergy,fitField,trackFieldBalance,harvestWeek} from '../web/fieldDiet.mjs'
import {installValley} from './valley.mjs'
import {territory} from './territory.mjs'
import {startTrial} from './field-trials.mjs'

const root=process.argv[2]
const csv=['panel,arm,seed,days,moved,extra,requested,landed,shortWeeks,observed,error,bias']
for(const panel of ['m0','m2']){
  const read=s=>JSON.parse(readFileSync(root+'/hourly/'+panel+'.'+s))
  const source=read('2'),end=read('3'),history=[read('1.days'),read('2.days')],sample=read('3.days')
  const camps=source.tribes,moved=camps.filter((c,i)=>c.x!==end.tribes[i]?.x||c.z!==end.tribes[i]?.z).length
  const patches=source.groves.map(g=>[g.x,g.z,g.kind]),plots=Array(15).fill(0)
  for(const [,,k] of patches)plots[k]++
  for(const arm of ['A','Pilot','B']){
    const field=fitField(history),catchment={area:source.region.area,plots,patches}
    trackFieldBalance(field)
    const w={camps,origin:source.origin,region:source.region,setup:source.setup,social:{sites:source.sites.filter(s=>s.spring)},
      weekly:{rounds:{},landscape:{opening:[0]},catchment,field:{field,arm:'B',totals:{nut:0,root:0,plant:0,game:0}}}}
    startTrial(w,history,'L')
    if(arm==='A')catchment.grounds=territory(w,'land')
    else {installValley(w);catchment.grounds.pilot=arm==='Pilot'}
    let t=0,requested=0,landed=0,short=0,observed=0,error=0,bias=0
    for(w.quarter=0;w.quarter<4;w.quarter++)for(let week=0;week<13;week++){
      const span=week<12?7:[8,8,7,6][w.quarter]
      const rows=camps.map((c,i)=>({c,i,span,game:0,request:(sample[t+span].camps[i][3]-sample[t].camps[i][3])/2400}))
      harvestWeek(w,rows,week)
      if(rows.some(r=>r.request>r.plants+1e-6))short++
      for(const row of rows){
        assert.ok(row.plants>=0 && row.plants<=row.request+1e-6)
        requested+=row.request
        landed+=row.plants
      }
      t+=span
      for(const [i,n] of sample[t].standing.entries()){
        const center=catchment.grounds.groups[i].reduce((s,r)=>s+(r.side?0:r.stock),0)
        const actual=n*fieldEnergy(i)
        observed+=actual
        error+=Math.abs(center-actual)
        bias+=center-actual
      }
    }
    assert.equal(t,365)
    csv.push([panel,arm,source.origin,t,moved,end.tribes.length-camps.length,requested,landed,short,observed,error,bias].join(','))
  }
}
writeFileSync(root+'/valley-holdout.csv',csv.join('\n')+'\n')
console.log(csv.join('\n'))
