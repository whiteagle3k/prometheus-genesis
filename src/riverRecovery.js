// Field anchors, assumptions and sensitivity limits in docs/river-food/README.md.
// Survival is annual. Egg -> 0+ includes all early losses through establishment.
// The two older founder bins share one transition to the fishable age class.
import {rand} from './island.js'
import {yearHours} from './species.js'

const trout={spawn:11,hatch:2,eggs:Math.round(6.26*187.5**.89),early:.026,juvenile:.50,adult:.45}
const grayling={spawn:4,hatch:6,eggs:1800,early:.011,juvenile:.44,adult:.39}

function survivors(clock,n,p){
  let count=0
  for(let i=0;i<n;i++)if(rand(clock)<p)count++
  return count
}

// A Beverton-Holt nursery response. Size nursery habitat so the deterministic
// unharvested equilibrium matches the existing adult biomass reference.
// Habitat is a ceiling on production. Neither eggs nor adults are restocked.
export function recoverReach(w,r,m){
  const s=r.grayling?grayling:trout
  if(m===s.spawn)r.eggs=Math.floor(r.available/2)*s.eggs
  if(m!==s.hatch)return
  const year=Math.floor(w.time/yearHours(w))
  const key=(w.origin^Math.imul(year+1,0x9e3779b1)^Math.imul(r.river+1,0x85ebca6b)^s.hatch)>>>0
  const clock={seed:(key^Math.imul(r.uid,0xc2b2ae35))>>>0}
  const low=s.eggs*.5*s.early
  const replacement=(1-s.adult)/s.juvenile**2
  const nursery=(r.referenceCapacity??r.capacity)*low/(low/replacement-1)
  const potential=r.eggs*s.early
  // Year strength shared by conspecifics in a basin. A scenario, not measured discharge.
  const strength=.6+.8*rand({seed:key})
  const fry=Math.floor(strength*potential/(1+potential/nursery)+rand(clock))
  r.eggs=0
  const [first,...older]=r.young
  const retained=survivors(clock,r.available,s.adult)
  const recruits=survivors(clock,older.reduce((a,b)=>a+b,0),s.juvenile)
  r.amount=Math.min(r.capacity,retained+recruits)
  r.young=[fry,survivors(clock,first,s.juvenile)]
}
