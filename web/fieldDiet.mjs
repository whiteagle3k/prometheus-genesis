// Research continuation only. Field and pantry units are 2400-kcal rations.
// Composition uses the hourly kitchen's prepared food categories.
import {allocate} from './catchment.mjs'
import {plantKcal} from '../src/nutrition.js'
import {classify} from '../src/seasonalStorage.js'
import {countMeal,newDietMemory} from '../src/winterDiet.js'

const kcal=2400
const lengths=[92,92,91,90]
const sum=a=>a.reduce((s,n)=>s+n,0)
const clamp=x=>Math.min(1,Math.max(0,x))
export const roots=new Set([3,10,12])
const nuts=new Set([5,8,14])
const zeros=()=>Array(15).fill(0)
const mean=values=>sum(values)/values.length
export const fieldEnergy=i=>plantKcal(i,{forest:true})*(i===8?.9:1)/kcal
function mix(food){
  const n=newDietMemory()
  countMeal(n,food,true)
  return [n.protein/n.kcal,n.fat/n.kcal]
}
const profiles=zeros().map((_,i)=>{
  const raw=classify([1,0,0],i)
  if(i===8)raw[9]=1
  return mix(raw)
})
const meat=mix([0,1,0]),fish=mix([0,0,1])
// Midpoints for mature milk, normalised using the same 4/9/4 conversion.
const milkTotal=4*1.05+9*3.4+4*7.25
const milk=[4*1.05/milkTotal,9*3.4/milkTotal]
const blend=(a,x,b,y)=>x+y>0 ? [(a[0]*x+b[0]*y)/(x+y),(a[1]*x+b[1]*y)/(x+y)] : a
export function mealGrams(energy,shares){
  const protein=energy*shares[0],fat=energy*shares[1]
  if(!(energy>=0 && protein>=0 && fat>=0 && protein+fat<=energy+1e-6))throw Error('Invalid meal')
  return [protein/4,fat/9,Math.max(0,energy-protein-fat)/4]
}

// Estimate net seasonal replacement, including wildlife and field losses,
// from two hourly years. Negative net production remains a field loss.
// The third year is not an input. Spring starts with the actual Y2 stock.
export function fitField(histories){
  if(histories.length!==2)throw Error('Expected two years')
  for(const days of histories){
    if(days.length!==366 || days.some((d,i)=>d.day!==i ||
      [d.standing,d.limit,d.crops].some(a=>a?.length!==15 || a.some(x=>!Number.isFinite(x)||x<0))))
      throw Error('Incomplete plant ledger')
    const delivered=d=>sum(d.camps.map(c=>c[3]))
    for(const d of days)if(Math.abs(sum(d.crops)-delivered(d)+delivered(days[0]))>.01)
      throw Error('Unclassified plant return')
  }
  const last=histories[1][365]
  const stock=last.standing.map((x,i)=>x*fieldEnergy(i))
  const capacity=last.limit.map((x,i)=>x*fieldEnergy(i))
  let t=0
  const seasons=lengths.map(length=>{
    const land=zeros(),weeks=[]
    let labour=0
    for(let i=0;i<13;i++){
      const span=i===12?length-84:7
      const net=zeros(),caught=zeros()
      for(const days of histories){
        const a=days[t],b=days[t+span]
        for(let j=t;j<t+span;j++)labour+=days[j].work
        for(let j=0;j<15;j++){
          const got=(b.crops[j]-a.crops[j])/kcal
          if(got<0)throw Error('Negative returns')
          net[j]+=(got+(b.standing[j]-a.standing[j])*fieldEnergy(j))/2
          caught[j]+=got
          land[j]+=got
        }
      }
      weeks.push({net,caught})
      t+=span
    }
    const total=sum(land)
    for(const row of weeks){
      const n=sum(row.caught)
      // One week of shrinkage toward the whole season for rare crops.
      row.share=row.caught.map((x,i)=>total?(x+land[i]/13)/(n+total/13):0)
      delete row.caught
    }
    return {rate:labour?total/labour:0,weeks}
  })
  return {stock,capacity,seasons,initial:sum(stock),grown:0,loss:0,picked:0,limited:0}
}

// The hourly engine already counted adult expenditure. Estimate the
// remaining cost for ages 3–17 after subtracting the infant schedule.
// Use only the roster up to the handoff, including deaths and births.
export function childFactor(world,histories){
  const expense=sum(histories.map(days=>days[365].expense-days[0].expense))
  let predicted=0,infant=0
  for(const p of world.people){
    if(p.born+18*8760<=8)continue
    for(let t=20;t<world.time;t+=24){
      if(p.born>t || (p.died && p.died<=t))continue
      const age=(t-p.born)/8760
      if(age>=18)break
      if(age<3)infant+=age<.5?500+140*age:age<.75?615:age<1?686:age<2?894:1150
      else predicted+=1.17*kcal*(age<4?.45:age<13?.72:1)
    }
  }
  if(!predicted)return 1
  const factor=(expense-sum(world.calibration.adultEnergy)-infant)/predicted
  if(!Number.isFinite(factor) || factor<=0)throw Error('Missing child expenditure')
  return factor
}

export function startField(w,world,histories,arm){
  if(!['A','T','B'].includes(arm) || w.weekly.field || w.weekly.provision?.arm!=='B')
    throw Error('Invalid field trial')
  const field=fitField(histories)
  const masses=[0,1].map(sex=>{
    const values=world.people.filter(p=>p.sex===sex && !p.died && w.time-p.born>=18*8760 && p.body?.mass>0)
    return values.length?mean(values.map(p=>p.body.mass)):60
  })
  const adultKcal=masses.map((_,sex)=>24*world.calibration.adultEnergy[sex]/world.calibration.adultHours[sex])
  if(!adultKcal.every(v=>Number.isFinite(v) && v>0))throw Error('Missing adult expenditure')
  const childScale=childFactor(world,histories)
  w.weekly.field={arm,field,masses,adultKcal,childScale,totals:{dietDays:0,adultDays:0,proteinLow:0,proteinG:0,fatG:0,carbG:0,
    oral:0,milk:0,processing:0,plant:0,root:0,nut:0,game:0,fish:0,visits:0,effort:0,skipped:0,
    smallDays:0,smallEmpty:0,smallEligible:0,smallPaired:0,smallFree:0,smallKin:0,smallRemote:0,smallStarts:0,
    starts:0,exposed:0,nutrition:0,cooldown:0,partnerAge:0,opportunity:0}}
  for(const [i,t] of world.tribes.entries()){
    const n=newDietMemory()
    countMeal(n,t.diet.stock,true)
    for(const cache of world.region.caches)if(cache.owner===i && cache.x===t.x && cache.z===t.z)
      countMeal(n,cache.stock,true)
    w.camps[i].composition=n.kcal?[n.protein/n.kcal,n.fat/n.kcal]:profiles[3]
  }
}

// The long projection can accumulate millions of fractional flows even
// on an empty island. Compensate only ledger sums. Keep the actual stock
// updates and the conservation tolerance identical to historical runs.
function recordFlow(field,key,amount){
  const c=field.compensated
  if(!c){
    field[key]+=amount
    return
  }
  c.naive[key]+=amount
  const corrected=amount-c[key]
  const total=field[key]+corrected
  c[key]=(total-field[key])-corrected
  field[key]=total
}

export function trackFieldBalance(field){
  const {grown,loss,picked}=field
  field.compensated={grown:0,loss:0,picked:0,naive:{grown,loss,picked},peak:0,naivePeak:0}
}

function checkFieldBalance(field,message){
  const stock=sum(field.stock)
  const residual=f=>Math.abs(field.initial+f.grown-f.loss-f.picked-stock)
  const error=residual(field),c=field.compensated
  if(c){
    c.peak=Math.max(c.peak,error)
    c.naivePeak=Math.max(c.naivePeak,residual(c.naive))
  }
  if(!(error<=1e-4))throw Error(message+' residual '+error)
}

export function openField(w,week){
  const {field,arm}=w.weekly.field
  const season=field.seasons[w.quarter%4]
  const row=season.weeks[week]
  if(arm==='B')for(let j=0;j<15;j++){
    const before=field.stock[j]
    // A fitted fraction acts on each plot's own vacancies (or stock for
    // losses). Grounds.harvest applies this same fractional change locally.
    const rate=field.turnover?.[w.quarter%4][week][j]
    const net=rate==null?row.net[j]:rate*(rate>=0?field.capacity[j]-before:before)
    const after=Math.max(0,Math.min(field.capacity[j],before+net))
    if(after>before)recordFlow(field,'grown',after-before)
    else recordFlow(field,'loss',before-after)
    field.stock[j]=after
  }
  return row
}

// Measured returns already paid ordinary care and fishing. Price extra travel
// and actual fishing with the same effective labour units used at handoff.
export function collectionRate(w,r,work,week){
  const season=w.weekly.field.field.seasons[w.quarter%4]
  const [x,z]=w.weekly.scale.sites[r.i]??[]
  const observed=x===r.c.x && z===r.c.z?w.weekly.scale.seasons[w.quarter%4].peaks[r.i]:0
  const ceiling=Math.max(0,r.potential-r.game,observed??0)
  const fit=w.weekly.catchment
  if(fit){
    const sample=fit.effort[w.quarter%4]
    const days=(r.c.stock+r.c.preserved)/Math.max(r.need,1e-9)
    const pressure=Math.min(1,Math.max(0,1-days/7))
    const rate=sample.rate+pressure*(sample.upper-sample.rate)
    // Work and local site capacity are separate constraints. The weather
    // shock has already entered potential, so apply it once to the other terms.
    const cap=Math.min(Math.max(0,r.potential-r.game,(observed??0)*r.weatherFactor),20*r.supply*r.weatherFactor)
    if(r.dig)r.dig.cap=cap*r.span
    return Math.min(cap,rate*work*r.weights[week]*r.weatherFactor)
  }
  return Math.min(ceiling,20*r.supply,season.rate*work*r.weights[week])*r.weatherFactor
}

// Resolve simultaneous claims together. A move does not reseed a patch.
export function harvestWeek(w,rows,week){
  const {arm,field,totals}=w.weekly.field
  const trial=w.weekly.trial
  const {share}=trial?.open?trial.open(w,week,recordFlow):openField(w,week)
  const shared=w.weekly.basin?.shared
  const targets=shared?rows:rows.filter(r=>!r.c.outside)
  const model=w.weekly.catchment
  if(model){
    const taken=model.grounds?.harvest(field,targets,share)??allocate(field,targets,share,model,w.region.km)
    trial?.camps?.(w,targets,taken,share,week)
    for(const [j,r] of targets.entries()){
      r.plants=sum(taken[j])
      if(shared && r.c.outside)w.weekly.basin.settle(r)
      let protein=0,fat=0
      for(const [i,n] of taken[j].entries()){
        field.stock[i]-=n
        if(field.stock[i]<-1e-7)throw Error('Overdrawn catchment')
        field.stock[i]=Math.max(0,field.stock[i])
        if(roots.has(i))totals.root+=n
        if(nuts.has(i))totals.nut+=n
        protein+=profiles[i][0]*n
        fat+=profiles[i][1]*n
      }
      recordFlow(field,'picked',r.plants)
      field.limited+=Math.max(0,r.request-r.plants)
      const mix=r.plants?[protein/r.plants,fat/r.plants]:profiles[3]
      r.foodMix=blend(mix,r.plants,meat,r.game*r.span)
      totals.plant+=r.plants
      totals.game+=r.game*r.span
    }
    trial?.close(w,week,recordFlow)
    checkFieldBalance(field,'Unbalanced catchment')
    return
  }
  const requested=sum(targets.map(r=>r.request))
  let got=0,protein=0,fat=0
  for(let i=0;i<15;i++){
    const ask=requested*share[i]
    const n=arm!=='B'?ask:Math.min(ask,field.stock[i])
    if(arm==='B'){
      field.stock[i]-=n
      recordFlow(field,'picked',n)
      field.limited+=ask-n
    }
    got+=n
    if(roots.has(i))totals.root+=n
    if(nuts.has(i))totals.nut+=n
    protein+=profiles[i][0]*n
    fat+=profiles[i][1]*n
  }
  totals.plant+=got
  for(const r of targets){
    r.plants=arm!=='B'?r.request:requested?r.request*got/requested:0
    r.foodMix=blend(got?[protein/got,fat/got]:profiles[3],r.plants,meat,r.game*r.span)
    totals.game+=r.game*r.span
  }
  checkFieldBalance(field,'Unbalanced plant bank')
}

export function transferMix(c,d,fraction){
  if(!d || !c.composition)return
  d.composition=blend(d.composition??profiles[3],sum(d.lots),c.composition,sum(c.lots)*fraction)
}

export function incomingMix(r,delayed,amount){
  if(!r.foodMix)return
  if(delayed?.mix)r.foodMix=blend(r.foodMix,Math.max(0,amount),delayed.mix,delayed.amount)
}

export function mealPool(w,r){
  const state=w.weekly.field
  if(!state || r.c.outside)return
  const food=blend(r.c.composition??profiles[3],r.openingStock,r.foodMix,r.production)
  r.c.composition=blend(food,r.openingStock+r.production,fish,r.fish)
  state.totals.fish+=r.fish
}

// Composition tracer for a well-mixed pantry. Preserve the donor's shares
// with gifts. Unobserved exterior rations use the receiving camp's mix.
export function gift(r,amount,profile=meat){
  if(!r.c.composition)return
  r.c.composition=blend(r.c.composition,Math.max(0,r.balance+r.need),profile??r.c.composition,amount)
}

export function recordDiet(w,r,accounts,paid,catchup=0){
  if(r.c.outside)return
  const {totals,masses}=w.weekly.field
  const shares=r.c.composition
  const accepted=Math.min(1,Math.max(0,1+r.balance/r.need))
  let demand=0,oral=0,produced=0
  const gains=sum(accounts.map(x=>x.gain*x.unit))
  for(let i=0;i<accounts.length;i++){
    const x=accounts[i],f=r.family[i],p=x.p
    if(f.p!==p)throw Error('Family account mismatch')
    const nursing=accepted*f.production/.8
    const receipt=accepted*f.milk
    // Relief reallocates solids only. Milk-only infants have no solids.
    const extra=gains>0?paid*kcal*x.gain*x.unit/gains:0
    const solid=Math.max(0,f.food*accepted+(x.beforeRelief-(x.solidGap??x.gap))*f.base)+extra+(x.mealPaid??0)
    const total=solid+receipt
    const mix=blend(shares,solid,milk,receipt)
    const [protein,fat,carb]=mealGrams(total,mix)
    const a=p.diet7??={energy:0,protein:0,fat:0,carb:0,weight:0}
    a.energy=a.energy*6/7+total
    a.protein=a.protein*6/7+protein
    a.fat=a.fat*6/7+fat
    a.carb=a.carb*6/7+carb
    a.weight=a.weight*6/7+1
    if(x.a>=18){
      totals.adultDays++
      if(a.protein/a.weight<.83*masses[p.sex])totals.proteinLow++
    }
    totals.proteinG+=protein
    totals.carbG+=carb
    totals.fatG+=fat
    totals.dietDays++
    totals.milk+=receipt
    produced+=nursing
    oral+=total
    demand+=solid
  }
  if(Math.abs(demand-(r.need*accepted+paid+catchup)*kcal)>.001)throw Error('Unbalanced individual meals')
  totals.oral+=oral
  totals.processing+=produced*.2
}

// An incentive for dietary diversity, not a medical threshold or direct
// mortality change. Same target shares as the hourly winter-diet policy.
export function appetite(p){
  const a=p.diet7
  return a?.energy?Math.max(clamp(1-4*a.protein/(.15*a.energy)),clamp(1-9*a.fat/(.18*a.energy))):0
}
