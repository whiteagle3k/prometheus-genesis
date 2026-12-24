import {dist} from '../src/island.js'
import {totalKcal} from '../src/nutrition.js'

// Living co-residents are observed at loss, even if they are away.
// Body reserves and an absent traveller's ration are not pantry supplies.
export function peers(w,p,c,arm,seed){
  const adults=w.people.filter(a=>a.tribe===c.id && !a.died && w.time-a.born>=18*8760)
  const others=w.people.filter(a=>a.tribe===c.id && !a.died && a.hp>0)
  const home=others.filter(a=>dist(a,c)<=6)
  const stock=w.region.caches.find(s=>s.owner===c.id && s.x===c.x && s.z===c.z)
  const sum=(people,fn)=>people.reduce((n,a)=>n+fn(a),0)
  return {arm,seed,elapsed:w.time-8,camp:c.id,person:p.id,age:Math.floor((w.time-p.born)/8760),
    home:+(dist(p,c)<=6),adults:adults.length,others:others.length,near:home.length,
    hungry:others.filter(a=>a.hunger>=48).length,high:others.filter(a=>a.hunger>=82).length,
    depleted:others.filter(a=>!a.reserve).length,bodyKcal:sum(others,a=>a.reserve??0),
    fedAdult:adults.filter(a=>a.hunger<48).length,nearFed:home.filter(a=>a.hunger<48).length,
    carried:sum(home,a=>a.provisions?totalKcal(a.provisions):0),
    pantry:totalKcal(c.diet.stock),cache:stock?totalKcal(stock.stock):0}
}
