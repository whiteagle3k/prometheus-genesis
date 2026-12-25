import assert from 'node:assert/strict'
import {balance} from '../src/wolves.js'
import {countMeal} from '../src/winterDiet.js'
import {storeTarget} from '../src/stewardship.js'
import {season} from '../src/species.js'

// All counters live outside the simulated state. Verify by matching the
// uninstrumented control hashes at setup, year one and year ten.
export function dietObserver(w){
  const n={kcal:0,protein:0,fat:0,bankHours:0,drives:0,driveFish:0,planDays:0,targets:0}
  for(const c of w.tribes)c.diet.onRation=meal=>countMeal(n,meal,!!w.shortfall)
  w.onBankHour=()=>n.bankHours++
  w.onCatchSession=(method,catchCount)=>{
    if(method==='drive'||method==='both'){
      n.drives++
      n.driveFish+=catchCount
    }
  }
  return {
    day(){
      if(season(w)!==2)return
      for(const c of w.tribes)if(c.size && c.closed==null){
        n.planDays++
        n.targets+=storeTarget(w,c)
      }
    },
    census(row){
      for(const key of Object.keys(w.packs.meat))assert.equal(balance(w,key),0)
      assert.equal(n.kcal,row.eatenPlants+row.eatenMeat+row.eatenFish)
      assert.ok(n.bankHours>=row.casts*2)
      assert.equal(n.driveFish,row.driveCatch)
      const m=w.packs.meat.wolf
      return {...n,carcassKg:m.created,packKg:m.wolf,wolfRot:m.spoiled,
        revisits:w.resilience.pack.revisits,recovered:w.resilience.pack.recoveredKg,
        wolfHours:w.calibration.wolfHours,calves:w.wildlife[0].born,piglets:w.wildlife[1].born,
        winterBrowse:w.fieldwork.winterGrazed,field:w.range.stats.fieldKcal}
    }
  }
}
