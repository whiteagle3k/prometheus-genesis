// Isolate the game's hunger pathway. Water, sleep, shelter and survival from
// all unrelated hazards are held constant. No predictions for real people.
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {expenditure} from '../src/nutrition.js'
import {hungerDamage} from '../src/stamina.js'
import {useReserve} from '../src/provisioning.js'
import assert from 'node:assert/strict'

console.log('seed,person,openingReserve,profile,kcal,damageHour,deathHour')
for(const seed of studySeeds){
  const w=rangeTrial(seed,'Q')
  const start=w.time
  for(const person of w.people){
    if(start-person.born<18*8760)continue
    for(const mode of ['rest','walking','depleted']){
      const p={...person,hp:100,hunger:0,action:'home'}
      if(mode==='depleted')p.reserve=0
      const energy=p.reserve
      const used=w.provisioning.used
      w.time=start
      let damage=0,kcal=0
      while(p.hp>0){
        const h=w.time++-start
        assert.ok(h<120*24)
        const distance=mode==='walking' && h%24<10 ? 1/w.region.km : 0
        const hourly=expenditure(w,p,distance,1,null)
        kcal+=hourly
        p.hunger=Math.min(110,useReserve(w,p,p.hunger+hourly/48))
        if(p.hunger>95){
          damage||=h+1
          p.hp-=hungerDamage(w,p)
        }
      }
      assert.equal(w.provisioning.used-used,energy)
      console.log([seed,p.id,energy,mode,kcal,damage,w.time-start].join(','))
    }
  }
}
