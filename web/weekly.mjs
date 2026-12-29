import {provisionBank,closeBanks} from './corridor.mjs'
import {observeSupply,assessSupply} from './rangeStudy.mjs'
import {blockBackground,growRoster,settleMeals,quarterEvents,mealFlow} from './clock.mjs'
import {conceptionChance} from '../src/demography.js'
import {hungerKcal} from '../src/nutrition.js'
import {harvestWeek,collectionRate,mealPool,recordDiet,gift} from './fieldDiet.mjs'
import {reliefDay} from './relief.mjs'
import {settleReserves} from './provisioningStudy.mjs'
import {openDay,planWeek} from './dailyFood.mjs'
import {ageStores,closeStores} from './weeklyStores.mjs'
import {plantBudget,storageLoss,refillAccounts} from './weeklyScale.mjs'
import {deliverLand,settleLoads,shareShortfall} from './weeklyLogistics.mjs'
import {familyBudget,milkAccounts,shapeWeek} from './weeklyCalibration.mjs'
// Opt-in continuation of a camp-network checkpoint. Social and household
// budgets are in 2,400 kcal rations. Wildlife production remains seasonal.
import {rand,clamp} from '../src/island.js'
import {assemble,resettle,linkDistance} from './frontier.mjs'
import {grantChance} from '../src/exchange.js'
import {burden} from '../src/recessive.js'
import {prepareAgents,beginAgents} from '../src/entities.js'
import {riverQuarter} from './seasonalRiver.mjs'
import {age,inside,fertile,excluded,addNeighbours,prepareFamilies,arrangeCare,familyWeek} from './weeklyFamilies.mjs'

const durations=[92,92,91,90]
const ration=a=>1.17*(a<4?.45:a<13?.72:1)
export function enableWeekly(w,roster,source){
  if(!w.social || w.weekly || w.quarter%4)throw Error('Expected annual camp checkpoint')
  w.weekly={start:w.time,seed:(w.origin^0x51af2)>>>0,weeks:0,stats:{
    arrivals:0,departures:0,externalBirths:0,externalDeaths:0,externalHunger:0,
    fosterPlacements:0,firstBirths:0,firstAges:0,intervals:0,months:0,unions:0,newUnions:0,
    eligibleDays:0,pairedDays:0,unmatchedDays:0,kinBlockedDays:0,remoteDays:0,
    cohortFirst:0,cohortAges:0,visits:0,preventive:0,repaid:0,lessons:0,recalled:0,shortWeeks:0,bandWeeks:0}}
  if(source)addNeighbours(w,source)
  prepareFamilies(w,roster)
}

// Keep the observation date and place through teaching. A bad season
// increases the desired buffer and the frequency of visits next year.
function remember(w,r){
  const q=w.quarter%4, {band,c}=r
  const known=p=>{
    const a=p.lore?.[q]
    return a && a.x===c.x && a.z===c.z && w.quarter-a.at<=16
  }
  const teacher=band.find(p=>age(w,p)>=18 && known(p))
  const pupil=band.find(p=>age(w,p)>=7 && age(w,p)<18 && !known(p))
  if(teacher && pupil){
    ;(pupil.lore??={})[q]={...teacher.lore[q],taught:true}
    w.weekly.stats.lessons++
  }
  const guide=band.find(p=>age(w,p)>=12 && known(p) && p.lore[q].taught)??teacher
  if(!guide)return 2
  const a=guide.lore[q]
  if(a.taught)w.weekly.stats.recalled++
  return a.danger || a.game+a.fish+a.plants<1 ? 4 : 2
}

function visit(w,rows){
  const links=new Map(), {stats,weeks}=w.weekly, {ties,stats:aid}=w.social
  const busy=new Set()
  for(const t of w.weekly.relief?.trips??[])busy.add(t.from)
  for(const a of rows.slice().sort((a,b)=>a.balance/a.need-b.balance/b.need)){
    if(!a.adults.length || busy.has(a.i))continue
    const field=w.weekly.field
    const seeking=(field?.extraVisits??(field?.arm==='B')) && (!a.c.outside || w.weekly.corridor?.mobile) ?
      a.adults.filter(p=>p.partner==null && fertile(w,p) && w.time-p.unpairedSince>=92*24) : []
    const routes=[]
    for(const b of rows){
      if(a===b || busy.has(b.i) || !b.adults.length)continue
      const key=a.i+'/'+b.i, back=b.i+'/'+a.i
      if(ties[key]?.hostile>w.quarter || ties[back]?.hostile>w.quarter)continue
      const edge=a.c.outside || b.c.outside
      const km=linkDistance(w,a.c,b.c)
      if(km>(edge?30:20))continue
      const kin=a.band.some(p=>b.band.some(q=>p.parents.includes(q.id) ||
        q.parents.includes(p.id) || p.parents.some(k=>q.parents.includes(k))))
      const route=a.c.routes[b.i]
      const known=route && route.x===b.c.x && route.z===b.c.z && w.quarter-route.at<=4
      const period=known?(kin?3:6):13
      const urgent=known && a.balance<a.need*a.buffer && route.spare && weeks-route.seen<=6
      // A seasonal search can advance a real visit to a known hearth.
      // No match without physical contact, travel cost and pedigree checks.
      const search=!!known && seeking.length>0 && weeks-route.seen>=3 &&
        seeking.some(p=>b.adults.some(f=>f.sex!==p.sex && f.partner==null && fertile(w,f) &&
          !(f.seekAfter>w.time) && !excluded(w,p,f)))
      if(!urgent && !search && (weeks+3*Math.min(a.i,b.i)+Math.max(a.i,b.i))%period)continue
      const cost=(km/3.5+km/2.8+1)/8
      const available=a.schedule?.days.length??a.span
      if(w.weekly.calibration?.aid && cost>available)continue
      if(cost>(a.schedule?.production??a.production) || cost>a.adults.length*available)continue
      if(a.schedule && cost>a.balance+a.need)continue
      routes.push({b,key,back,km,kin,cost,urgent,search})
    }
    const route=routes.sort((a,b)=>b.urgent-a.urgent || Number(b.search)-Number(a.search) || a.km-b.km)[0]
    if(!route)continue
    const {b,key,back,km,kin,cost}=route
    if(route.search)w.weekly.field.totals.visits++
    a.balance-=cost
    aid.travel+=cost
    busy.add(a.i)
    busy.add(b.i)
    stats.visits++
    links.set(key,km)
    links.set(back,km)
    for(const [x,y] of [[a,b],[b,a]])x.c.routes[y.i]={
      x:y.c.x,z:y.c.z,at:w.quarter,seen:weeks,spare:y.balance>2*y.need}
    const exchange=w.weekly.calibration?.aid
    // A guide can carry one parcel and must leave the donor's own buffer.
    const floor=exchange?Math.max(2,b.buffer):2
    const give=Math.min(5.64,b.balance-floor*b.need,a.buffer*a.need-a.balance)
    const prior=ties[back]?.credit??0
    const repeats=exchange && w.quarter-(ties[key]?.met??-Infinity)<=4
    if(exchange){
      ;(ties[key]??={credit:0}).met=w.quarter
      ;(ties[back]??={credit:0}).met=w.quarter
    }
    const urgency=exchange?clamp(1-a.balance/(a.need*a.buffer)):clamp(-a.balance/a.need)
    if(give<.5 || rand(w.weekly)>=grantChance(.24,prior,urgency,.5,+kin,0,repeats ? .5 : 0)){
      if(exchange)stats.refusedTrips++
      continue
    }
    if(a.balance>=0)stats.preventive++
    if(prior>.01)stats.repaid++
    if(w.weekly.field)gift(a,give,b.c.composition??null)
    b.balance-=give
    a.balance+=give
    aid.sent+=give
    aid.received+=give
    aid.shipments++
    ties[key]={credit:clamp((ties[key]?.credit??0)+give/2)}
    ties[back]={credit:clamp(prior-give/2)}
    if(exchange)ties[key].met=ties[back].met=w.quarter
  }
  return links
}

function provision(w,r,span,trip,week){
  const {c,band}=r
  r.span=span
  r.adults=band.filter(p=>age(w,p)>=18 && age(w,p)<65 && p.energy>20)
  for(const p of band)p.careWork=0
  arrangeCare(w,band)
  const stores=(!c.outside || w.weekly.corridor) && w.weekly.provision?.stores
  const prepare=stores && w.quarter%4===2 && c.stock+c.preserved<stores.target*band.length
  if(stores)r.decay=stores.rates[w.quarter%4][week]
  const crisis=w.weekly.panel && (!c.outside || w.weekly.corridor) && c.stock+c.preserved<2*band.length
  if(crisis)w.weekly.stats.crisisWeeks++
  r.family=w.weekly.calibration?.milk?familyBudget(w,band):null
  let work=0,need=r.family?r.family.reduce((s,x)=>s+x.food/2400,0):0
  for(const p of band){
    const a=age(w,p)
    const redirect=(crisis || prepare) && a>=16 && p.energy>=40 && ['learn','explore'].includes(p.agent.goal)
    if(redirect && !crisis)w.weekly.stats.redirectedDays+=span
    const goal=redirect?'provision':p.agent.goal
    if(!r.family)need+=ration(a)
    if(a>=10)work+=Math.max(0,(a<16||a>=55?.58:1)-(p.careWork??0))*
      (goal==='provision'?1.12:goal==='recover'?.55:.93)*(.8+.22*p.skill+.13*p.genes.endurance)*(w.weekly?.childLoad?1:1-burden(p))
  }
  work=Math.max(0,work-trip.work-(r.fieldParty && w.weekly.trial?.plan ? 6/span : 0))
  const travel=Math.min(work*span,c.cost)
  work-=travel/span
  c.cost-=travel
  const prior=Math.min(Math.max(0,r.potential-(r.occupied??r.game)),Math.min(20*r.supply,work*1.7*Math.sqrt(r.supply))*r.yieldFactor)
  const calibrated=w.weekly.field && w.weekly.field.arm!=='A' && !c.outside
  // Return rates divide by attended worker-days, not by high-skill
  // equivalents. Remove the ordinary goal multiplier once. Care, injury,
  // fishing, travel and recovery remain explicit deductions.
  if(w.weekly.catchment)r.need=need
  const available=w.weekly.craft?.plan(r,work/.93,crisis || prepare) ?? work/.93
  if(w.weekly.trial?.camps){
    if(!w.weekly.trial.plan)r.fieldParty=null
    r.fieldWork=available*span
  }
  if(c.outside && w.weekly.corridor){
    provisionBank(w,r,available,week)
    r.need=Math.max(Number.EPSILON,need)
    return
  }
  r.dailyPlants=calibrated ? collectionRate(w,r,available*(r.carryFactor??1),week) :
    plantBudget(w,r,work,prior)*r.weights[week]
  r.request=span*r.dailyPlants
  r.plants=r.request
  // The last residents may be entirely dependent on milk.
  if(!need)need=Number.EPSILON
  r.need=need
}

function finishProvision(w,r,trip){
  const {c,need,span}=r
  r.production=w.weekly.field?.arm==='B' && (!c.outside || w.weekly.corridor) ? r.plants+r.game*span :
    (r.dailyPlants+r.game)*span
  // The field team's load has its own travel delay. Keep it out of
  // both the ordinary land queue and the distributed daily harvest.
  if(r.fieldParty)r.production-=r.fieldParty.load
  if(w.weekly.logistics)deliverLand(w,r)
  if(c.outside && w.weekly.corridor){
    trip.food=r.bankFish
    trip.daily.fill(r.bankFish)
  }
  r.fish=trip.food*span
  if(w.weekly.daily){
    planWeek(w,r,trip)
    if(r.fieldParty?.load){
      const load=r.fieldParty.load,arrival=r.schedule.days[2]
      if(arrival.batches){
        // Batches are shared hourly samples. Leave them immutable.
        const scale=arrival.scale||1
        arrival.batches=[...arrival.batches,[8,load/scale,0,0]]
        arrival.scale=scale
      }
      arrival.land+=load
      r.schedule.production+=load
      r.schedule.grossLand+=load/span
    }
  }
  else balance(w,r)
  r.buffer=c.outside?2:remember(w,r)
  r.plantTotal+=r.plants
  r.fishTotal+=r.fish
  r.demand+=need*span
}

function balance(w,r){
  const {c,need,span}=r
  if(w.weekly.scale || w.onScale){
    r.spoiled=w.weekly.stores && (!c.outside || w.weekly.corridor) ? ageStores(w,r) : storageLoss(w,r)
    r.openingStock=c.stock+c.preserved
    if(w.weekly.field)mealPool(w,r)
  }
  r.balance=w.weekly.scale?.storage && (!c.outside || w.weekly.corridor) ?
    r.production+r.fish+r.openingStock-r.spoiled-need*span :
    r.production+r.fish+c.stock*.7**(span/91.25)+c.preserved*2**(-span/60)-need*span
}

function consume(w,r){
  const {c,band,span,need}=r, {stats}=w.weekly
  let surplus=Math.max(0,r.balance)
  const gap=Math.max(0,-r.balance/need)
  if(!c.outside){
    if(!r.schedule || r.endOfWeek)stats.bandWeeks++
    if(gap>0){
      if(r.schedule)stats.shortDays++
      if(!r.schedule || !r.schedule.short)stats.shortWeeks++
      if(r.schedule)r.schedule.short=true
    }
  }
  r.missing+=gap*need
  const accounts=r.family?milkAccounts(w,r):band.map(p=>{
    const a=age(w,p),cap=a<3?4:a<12?8:a<18?15:24
    const unit=ration(a)
    const start=p.reserveDays??(p.reserve!=null?Math.min(cap,p.reserve/(2400*unit)):cap*.8)
    return {p,a,cap,unit,start}
  })
  if(w.weekly.field)for(const x of accounts)x.beforeRelief=x.gap
  if(w.weekly.logistics?.sharing)shareShortfall(w,r,accounts)
  const timed=w.weekly.clock?.meals && (!c.outside || !!w.weekly.corridor)
  const catchup=timed?settleMeals(accounts,surplus,w.weekly.clock):0
  surplus=Math.max(0,surplus-catchup)
  const refill=accounts.reduce((s,x)=>s+((x.limit??x.cap)-x.start)*x.unit,0)
  const share=refill>0?Math.min(1,surplus/refill):0
  const net=w.weekly.scale?.reserves
  const deposit=w.weekly.provision?.reserves && (!c.outside || w.weekly.corridor)
    ? settleReserves(accounts,surplus,band.length,stats)
    : net?refillAccounts(accounts,surplus):share*refill
  if(w.weekly.field)recordDiet(w,r,accounts,deposit,catchup)
  surplus=Math.max(0,surplus-deposit)
  const paid=deposit+catchup
  let gain=0,draw=0
  for(const {p,a,cap,start,unit,limit=cap,gap:personal=gap,gain:stored} of accounts){
    const old=Math.max(0,-start)
    const added=net?stored:(limit-start)*share
    p.reserveDays=start-personal+added
    if(net)p.netKcal=p.reserveDays*unit*2400
    gain+=added*unit
    draw+=personal*unit
    const debt=Math.max(0,-p.reserveDays)
    const exposure=Math.max(0,debt**2-old**2)/(a<12?11:16)**2
    p.hungerRisk=1-(r.schedule?1-p.hungerRisk:1)*Math.exp(-exposure)
    p.hunger=clamp(70*(1-Math.max(0,p.reserveDays)/cap)+debt*3,0,100)
    p.stamina=p.energy=100-p.hunger*.75
    if(timed)p.hunger=clamp((p.mealDue+Math.max(0,-p.netKcal))/hungerKcal,0,110)
    if(w.familyCalendar && p.sex){
      const offset=r.schedule.days.indexOf(r.arrival)
      if(!offset)p.windowChance=0
      const now=w.time+24*offset
      if(!p.delivery && !(p.nextChild>now)){
        const chance=conceptionChance((now-p.born)/8760,p.hunger,p.hp,Math.max(0,r.balance+need)/band.length)
        p.windowChance+=chance*(1-p.windowChance)
      }
    }
    w.onRation?.(p,r,personal,start)
  }
  if(r.inventory){
    const excess=closeStores(r,surplus)
    stats.excessRations+=excess
    // Daily drying is already included in spoiled when computing balance.
    if(c.outside){
      const use=paid+c.stock+c.preserved+excess
      if(!(Math.abs(Math.max(0,r.balance)-use)<1e-6 && gain<=paid+1e-6))
        throw Error('Unbalanced exterior meals')
    }else w.onScale?.(r,{draw,gain,paid,excess,drying:0})
    return
  }
  const capacity=w.weekly.calibration?.land && !c.outside ?
    w.weekly.calibration.carryDays*band.length : need*.65*r.days
  const keep=Math.min(surplus,capacity)
  if(w.weekly.calibration && !c.outside)stats.excessRations+=surplus-keep
  const dried=Math.min(keep,r.fish+c.preserved*2**(-span/60))
  c.stock=keep-dried
  c.preserved=dried-.1*Math.max(0,dried-c.preserved*2**(-span/60))
  if(w.onScale && !c.outside)w.onScale(r,{draw,gain,paid,excess:surplus-keep,drying:dried-c.preserved})
}

function mortality(w,span,days,epidemic,conflict){
  const {stats}=w.weekly
  w.people=w.people.filter(p=>{
    const a=age(w,p)
    const base=a<1?.04:a<5?.008:.0025+.004*Math.exp((a-50)/8)
    const hazard=base*(w.weekly.childLoad?1:1+burden(p))*(p.uncared && a<12?1.5:1)+
      (epidemic?.14*(1-p.genes.immune):0)+(conflict && a>=16?.06:0)
    const roll=rand(w.weekly)
    const clock=w.weekly.clock
    let survival=(1-clamp(hazard))**(span/days)
    let background=0
    if(clock){
      const hourly=blockBackground(w,p,span)
      // Keep excess inherited/care risk, episodic illness and conflict.
      // Only replace the baseline component, once.
      const legacy=1-(1-clamp(base))**(span/days)
      const other=(1-clamp(hazard-base))**(span/days)
      if(inside(w,p)){
        clock.legacyRisk+=legacy
        clock.sharedRisk+=hourly
        clock.hungerRisk+=p.hungerRisk
      }
      if(clock.life)survival=(1-hourly)*other
      background=clock.life?hourly:legacy
    }
    if(roll>=1-(1-p.hungerRisk)*survival){
      if(!w.weekly.childLoad || roll>=1-(1-p.hungerRisk)*survival*w.weekly.childLoad(p,a,span))return true
      stats.loadDeaths++
    }
    if(clock){
      mealFlow(clock,'departed',p.mealDue??0)
      if(inside(w,p) && roll>=p.hungerRisk){
        if(roll<1-(1-p.hungerRisk)*(1-background))clock.background++
        else clock.other++
      }
    }
    w.onDeath?.(p,roll<p.hungerRisk)
    if(roll<p.hungerRisk){
      w.onHungerLoss?.(p)
      w.counts.hungerDeaths++
      if(!inside(w,p))stats.externalHunger++
    }
    if(!inside(w,p))stats.externalDeaths++
    w.counts.deaths++
    w.lineage[p.id][4]=w.time
    return false
  })
}

export async function weeklyQuarter(w,rows,backend,newborn){
  const q=w.quarter%4, days=durations[q]
  const spans=[...Array(12).fill(7),days-84]
  const {epidemic,conflict}=quarterEvents(w.weekly,rows.length>1)
  if(epidemic)w.counts.outbreaks++
  if(conflict)w.counts.clashes++
  for(const r of rows){
    const previous=w.time===w.weekly.start?92:durations[(q+3)%4]
    r.c.stock=r.c.store*previous
    r.c.preserved=r.c.dried*previous
    r.missing=r.plantTotal=r.fishTotal=r.demand=0
    const noise=spans.map(()=>1+.25*(2*rand(w.weekly)-1))
    shapeWeek(w,r,q,noise,spans)
    const mean=noise.reduce((s,x,i)=>s+x*spans[i],0)/days
    r.weights=noise.map(x=>x/mean)
  }
  for(const [week,span] of spans.entries()){
    if(week && w.people.length){
      if(backend)await prepareAgents(w,backend)
      beginAgents(w)
    }
    if(w.weekly.clock?.growth)growRoster(w)
    w.weekly.trial?.plan?.(w,rows,week)
    w.weekly.basin?.open(week)
    w.weekly.craft?.begin()
    const trips=riverQuarter(w,week*7,span)
    // A single stable pass keeps household order even on a full valley map.
    const bands=new Map()
    for(const r of rows)bands.set(r.i,r.band=[])
    for(const p of w.people)bands.get(p.tribe)?.push(p)
    const active=rows.filter(r=>r.band.length)
    if(w.weekly.logistics)settleLoads(w)
    for(const r of active)provision(w,r,span,trips[r.i],week)
    w.weekly.basin?.close()
    if(w.weekly.field)harvestWeek(w,active,week)
    if(w.weekly.craft)for(const r of active)w.weekly.craft.returned(r)
    for(const r of active)finishProvision(w,r,trips[r.i])
    let links
    const steps=w.weekly.daily?span:1
    for(let day=0;day<steps;day++){
      if(w.weekly.daily)for(const r of active){
        openDay(w,r,day)
        r.endOfWeek=day===steps-1
        balance(w,r)
        if(w.weekly.rangeStudy)observeSupply(w,r)
      }
      if(w.weekly.relief)await reliefDay(w,active,backend,day)
      if(day===steps-1){
        links=visit(w,active)
        w.weekly.craft?.share(active,links)
        w.weekly.trial?.referrals?.(w,active,links,week)
        assemble(w,active,links,week)
      }
      for(const r of active){
        consume(w,r)
        w.onWeek?.(r)
      }
    }
    w.time+=span*24
    w.weekly.weeks++
    mortality(w,span,days,epidemic,conflict)
    familyWeek(w,links,span,newborn)
  }
  for(const r of rows){
    const {c}=r
    if(w.weekly.rangeStudy)assessSupply(w,r)
    c.store=c.stock/days
    c.dried=c.preserved/days
    c.lastGap=r.missing/Math.max(1,r.demand)
    const witness=w.people.find(p=>p.tribe===r.i && age(w,p)>=18)
    if(!witness || c.outside)continue
    ;(witness.lore??={})[q]={at:w.quarter,x:c.x,z:c.z,danger:c.lastGap>.05,
      fish:r.fishTotal/r.demand,plants:r.plantTotal/r.demand,game:r.game*days/r.demand}
  }
  if(rows.some(r=>r.c.lastGap>.25))w.counts.shortageSeasons++
  w.weekly.trial?.closeCells?.(w)
  if(w.weekly.corridor)closeBanks(w,rows)
  resettle(w)
  w.quarter++
}
